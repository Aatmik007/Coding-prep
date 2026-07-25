const githubApi = require('./githubApi.service');
const repoAnalytics = require('./repoAnalytics.service');
const repositoryModel = require('../../models/repository.model');
const repositoryStatsModel = require('../../models/repositoryStats.model');

const CONCURRENCY = 4; // how many repos' per-repo analytics we compute at once

// Runs `worker` over `items` with at most `concurrency` in flight at a
// time. A hand-rolled concurrency limiter rather than firing
// Promise.all(items.map(worker)) unbounded - an account with 200
// repositories would otherwise fire 200+ simultaneous requests per
// analytics call, which is exactly the kind of burst GitHub's abuse-
// detection rate limiting exists to catch.
async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runNext() {
    const index = nextIndex;
    nextIndex += 1;
    if (index >= items.length) return;
    results[index] = await worker(items[index], index);
    await runNext();
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, runNext));
  return results;
}

function mapGitHubRepoToRow(repo, githubAccountId) {
  return {
    githubAccountId,
    githubRepoId: String(repo.id),
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    htmlUrl: repo.html_url,
    isPrivate: repo.private,
    isArchived: repo.archived,
    isFork: repo.fork,
    defaultBranch: repo.default_branch || 'main',
    primaryLanguage: repo.language,
    stargazersCount: repo.stargazers_count,
    forksCount: repo.forks_count,
    watchersCount: repo.watchers_count,
    openIssuesCount: repo.open_issues_count,
    sizeKb: repo.size,
    githubCreatedAt: new Date(repo.created_at),
    githubPushedAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
  };
}

// Fetches every repository, persists the metadata snapshot, then computes
// and persists per-repo stats + language bytes with bounded concurrency.
// Returns { repositories, languageBytesByName, recentCommitDates } so the
// caller (sync.service.js) can hand the language totals to languageSync
// and the commit-date sample to the active-hours/streak calculations
// without querying GitHub a second time for data already in hand.
async function syncRepositories(client, githubAccountId) {
  const rawRepos = await githubApi.fetchAllRepositories(client);
  const rows = rawRepos.map((repo) => mapGitHubRepoToRow(repo, githubAccountId));

  const created = await repositoryModel.replaceAllForAccount(githubAccountId, rows);
  // replaceAllForAccount returns the transaction's results array: index 0
  // is the deleteMany result, the rest are the created Repository rows in
  // the same order as `rawRepos`/`rows`.
  const persistedRepos = created.slice(1);

  const languageBytesByName = {};
  const recentCommitDates = [];

  await mapWithConcurrency(persistedRepos, CONCURRENCY, async (repoRow, index) => {
    const rawRepo = rawRepos[index];
    const [owner, name] = rawRepo.full_name.split('/');

    const [languages, stats] = await Promise.all([
      githubApi.fetchRepoLanguages(client, owner, name).catch(() => ({})),
      repoAnalytics.computeRepositoryStats(client, owner, name, githubAccountId),
    ]);

    for (const [language, bytes] of Object.entries(languages)) {
      languageBytesByName[language] = (languageBytesByName[language] || 0) + bytes;
    }

    for (const commit of stats.recentCommits) {
      if (commit.date) recentCommitDates.push(commit.date);
    }

    await repositoryStatsModel.upsertForRepository(repoRow.id, {
      commitCount: stats.commitCount,
      closedIssueCount: stats.closedIssueCount,
      contributorCount: stats.contributorCount,
      activeDays: stats.activeDays,
    });
  });

  return { repositories: persistedRepos, languageBytesByName, recentCommitDates };
}

module.exports = { syncRepositories };