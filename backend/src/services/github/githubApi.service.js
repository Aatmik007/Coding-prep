const axios = require('axios');
const ApiError = require('../../utils/ApiError');

const REST_BASE_URL = 'https://api.github.com';
const GRAPHQL_URL = 'https://api.github.com/graphql';
const OAUTH_TOKEN_URL = 'https://github.com/login/oauth/access_token';

// ---------------------------------------------------------------------
// Client factories
// ---------------------------------------------------------------------

// One axios instance per request, built with the calling user's own
// (decrypted) access token - GitHub API access is always made as that
// specific user, never with a shared app-level token, so every request
// is naturally scoped to exactly what that user has granted access to.
function createGitHubClient(accessToken) {
  return axios.create({
    baseURL: REST_BASE_URL,
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
}

function createGitHubGraphQLClient(accessToken) {
  return axios.create({
    baseURL: GRAPHQL_URL,
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });
}

// ---------------------------------------------------------------------
// Error mapping
// ---------------------------------------------------------------------

// Every GitHub call in this file goes through this before the error
// reaches a service/controller, so callers only ever see our own
// ApiError shape, never a raw axios error - this keeps GitHub-specific
// error handling in exactly one place.
function mapGitHubError(error) {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new ApiError(504, 'GitHub API request timed out. Please try again.');
  }

  if (!error.response) {
    // No response at all means a network-level failure (DNS, connection
    // refused, etc.) rather than GitHub itself returning an error.
    return new ApiError(502, 'Could not reach GitHub. Please check your connection and try again.');
  }

  const { status, headers, data } = error.response;
  const message = data?.message || 'GitHub API error';

  if (status === 401) {
    return new ApiError(401, 'Your GitHub connection has expired or been revoked. Please reconnect GitHub.');
  }

  if (status === 403) {
    const remaining = headers['x-ratelimit-remaining'];
    if (remaining === '0') {
      const resetAt = headers['x-ratelimit-reset']
        ? new Date(Number(headers['x-ratelimit-reset']) * 1000).toISOString()
        : undefined;
      return new ApiError(429, `GitHub API rate limit exceeded. Try again after ${resetAt || 'a short wait'}.`);
    }
    // 403 without a zeroed rate limit is either a secondary/abuse-detection
    // limit (handled by the retry wrapper before this point is reached) or
    // a genuine permission problem (e.g. token lacks the required scope).
    return new ApiError(403, `GitHub denied this request: ${message}`);
  }

  if (status === 404) {
    return new ApiError(404, 'The requested GitHub resource was not found.');
  }

  if (status >= 500) {
    return new ApiError(502, 'GitHub is currently unavailable. Please try again shortly.');
  }

  return new ApiError(status, message);
}

// ---------------------------------------------------------------------
// Retry strategy
// ---------------------------------------------------------------------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Wraps a single GitHub API call with retries for TRANSIENT failures
// only: network errors, 5xx responses, and GitHub's "secondary rate
// limit" (403 with a Retry-After header, distinct from the primary
// per-hour rate limit, which is never retried - see mapGitHubError).
// 4xx errors other than that are never retried, since retrying a 401 or a
// genuine 403 permission error would just fail identically every time.
// Uses exponential backoff (1s, 2s, 4s) capped at 3 attempts total.
async function requestWithRetry(makeRequest, { retries = 3, baseDelayMs = 1000 } = {}) {
  let lastError;

  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      return await makeRequest();
    } catch (error) {
      lastError = error;

      const status = error.response?.status;
      const retryAfterHeader = error.response?.headers?.['retry-after'];
      const isSecondaryRateLimit = status === 403 && retryAfterHeader;
      const isTransient = !error.response || status >= 500 || isSecondaryRateLimit;

      if (!isTransient || attempt === retries - 1) {
        throw mapGitHubError(error);
      }

      const delay = isSecondaryRateLimit
        ? Number(retryAfterHeader) * 1000
        : baseDelayMs * 2 ** attempt;
      await sleep(delay);
    }
  }

  throw mapGitHubError(lastError);
}

// ---------------------------------------------------------------------
// Pagination helper
// ---------------------------------------------------------------------

// Reads the "last" page number out of a GitHub Link header. When a list
// endpoint is requested with per_page=1, that page number IS the total
// item count - the standard trick for getting a cheap total (e.g. total
// commit count) without paginating through every item.
function getLastPageFromLinkHeader(linkHeader) {
  if (!linkHeader) return 1;
  const match = linkHeader.match(/<[^>]*[?&]page=(\d+)[^>]*>;\s*rel="last"/);
  return match ? Number(match[1]) : 1;
}

// ---------------------------------------------------------------------
// REST endpoints
// ---------------------------------------------------------------------

async function fetchAuthenticatedUser(client) {
  const res = await requestWithRetry(() => client.get('/user'));
  return res.data;
}

// Fetches every repository the user owns or collaborates on, following
// pagination until a page comes back short of a full page. Capped at 500
// repos (5 pages of 100) - a generous ceiling that protects the sync job
// from an unbounded number of API calls against an extreme outlier account.
async function fetchAllRepositories(client) {
  const perPage = 100;
  const maxPages = 5;
  let page = 1;
  let all = [];

  for (; page <= maxPages; page += 1) {
    const res = await requestWithRetry(() =>
      client.get('/user/repos', {
        params: { per_page: perPage, page, sort: 'updated', affiliation: 'owner,collaborator' },
      })
    );
    all = all.concat(res.data);
    if (res.data.length < perPage) break;
  }

  return all;
}

async function fetchRepoLanguages(client, owner, repo) {
  const res = await requestWithRetry(() => client.get(`/repos/${owner}/${repo}/languages`));
  return res.data; // { "JavaScript": 12345, "CSS": 678, ... } in bytes
}

async function fetchCommitCount(client, owner, repo) {
  try {
    const res = await requestWithRetry(() =>
      client.get(`/repos/${owner}/${repo}/commits`, { params: { per_page: 1 } })
    );
    return getLastPageFromLinkHeader(res.headers.link);
  } catch (error) {
    // An empty repository (no commits yet) returns 409 Conflict from this
    // endpoint - that's a legitimate "zero commits" answer, not a failure.
    if (error.statusCode === 409 || error.response?.status === 409) return 0;
    throw error;
  }
}

async function fetchContributorCount(client, owner, repo) {
  const res = await requestWithRetry(() =>
    client.get(`/repos/${owner}/${repo}/contributors`, { params: { per_page: 1, anon: 1 } })
  );
  return getLastPageFromLinkHeader(res.headers.link);
}

// Uses the Search API's `total_count` field directly, which is far cheaper
// than paginating a full result set just to count it.
async function fetchClosedIssueCount(client, owner, repo) {
  const res = await requestWithRetry(() =>
    client.get('/search/issues', {
      params: { q: `repo:${owner}/${repo} type:issue state:closed`, per_page: 1 },
    })
  );
  return res.data.total_count;
}

async function fetchPullRequestCount(client, username) {
  const res = await requestWithRetry(() =>
    client.get('/search/issues', { params: { q: `author:${username} type:pr`, per_page: 1 } })
  );
  return res.data.total_count;
}

async function fetchIssueCount(client, username) {
  const res = await requestWithRetry(() =>
    client.get('/search/issues', { params: { q: `author:${username} type:issue`, per_page: 1 } })
  );
  return res.data.total_count;
}

async function fetchOrganizations(client) {
  const res = await requestWithRetry(() => client.get('/user/orgs'));
  return res.data;
}

async function fetchRateLimit(client) {
  const res = await requestWithRetry(() => client.get('/rate_limit'));
  return res.data;
}

// Fetches the most recent commits on a repo's default branch, used by the
// repository-analytics pass to approximate "active days" without having
// to paginate a repo's entire commit history (see repoAnalytics.service.js).
async function fetchRecentCommits(client, owner, repo, count = 100) {
  const res = await requestWithRetry(() =>
    client.get(`/repos/${owner}/${repo}/commits`, { params: { per_page: count } })
  );
  return res.data;
}

// ---------------------------------------------------------------------
// GraphQL: contribution calendar
// ---------------------------------------------------------------------

const CONTRIBUTION_CALENDAR_QUERY = `
  query ($from: DateTime!, $to: DateTime!) {
    viewer {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

// Returns a flat array of { date: 'YYYY-MM-DD', count: number } for the
// last 365 days. This is the ONE call that gives us a full year of daily
// contribution counts in a single request - the REST API has no
// equivalent endpoint, which is why this is the one place this module
// uses GraphQL instead of REST.
async function fetchContributionCalendar(accessToken) {
  const client = createGitHubGraphQLClient(accessToken);
  const to = new Date();
  const from = new Date();
  from.setFullYear(from.getFullYear() - 1);

  const res = await requestWithRetry(() =>
    client.post('', {
      query: CONTRIBUTION_CALENDAR_QUERY,
      variables: { from: from.toISOString(), to: to.toISOString() },
    })
  );

  if (res.data.errors) {
    throw new ApiError(502, res.data.errors[0]?.message || 'GitHub GraphQL API error');
  }

  const weeks = res.data.data.viewer.contributionsCollection.contributionCalendar.weeks;
  return weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount }))
  );
}

// ---------------------------------------------------------------------
// OAuth code exchange (used by the "Connect GitHub" flow, Module 4)
// ---------------------------------------------------------------------

async function exchangeCodeForAccessToken({ clientId, clientSecret, code, redirectUri }) {
  const res = await requestWithRetry(() =>
    axios.post(
      OAUTH_TOKEN_URL,
      { client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri },
      { headers: { Accept: 'application/json' }, timeout: 15000 }
    )
  );

  if (res.data.error) {
    throw new ApiError(400, res.data.error_description || 'Failed to exchange GitHub authorization code');
  }

  return res.data; // { access_token, scope, token_type }
}

module.exports = {
  createGitHubClient,
  mapGitHubError,
  requestWithRetry,
  fetchAuthenticatedUser,
  fetchAllRepositories,
  fetchRepoLanguages,
  fetchCommitCount,
  fetchContributorCount,
  fetchClosedIssueCount,
  fetchPullRequestCount,
  fetchIssueCount,
  fetchOrganizations,
  fetchRateLimit,
  fetchRecentCommits,
  fetchContributionCalendar,
  exchangeCodeForAccessToken,
};