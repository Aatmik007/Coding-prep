const githubApi = require('./githubApi.service');
const cacheService = require('./cache.service');

const REPO_STATS_CACHE_TTL_SECONDS = 6 * 60 * 60; // 6 hours - these calls are the most expensive per-repo, cache longer than profile/repo-list

// "Active days" is approximated from a bounded sample of the repository's
// most recent commits (see fetchRecentCommits in githubApi.service.js),
// not its full history. Walking every commit ever made to every repo
// would blow past GitHub's rate limits for any account with real history,
// so this is a deliberate, documented trade-off: recent activity is what
// the dashboard actually cares about showing, not a perfectly exhaustive
// count going back to a repo's creation.
function countActiveDays(commits) {
  const days = new Set();
  for (const commit of commits) {
    const date = commit.commit?.author?.date || commit.commit?.committer?.date;
    if (date) days.add(date.slice(0, 10)); // "YYYY-MM-DD"
  }
  return days.size;
}

// Computes and returns { commitCount, closedIssueCount, contributorCount,
// activeDays, recentCommits }. `recentCommits` is passed back up (rather
// than only being used internally) because sync.service.js reuses that
// same sample across all repos to compute account-wide "active hours"
// without an extra round of API calls.
async function computeRepositoryStats(client, owner, repoName, githubAccountId) {
  const cacheKey = `github:repoStats:${githubAccountId}:${owner}/${repoName}`;

  return cacheService.withCache(cacheKey, REPO_STATS_CACHE_TTL_SECONDS, async () => {
    const [commitCount, closedIssueCount, contributorCount, recentCommits] = await Promise.all([
      githubApi.fetchCommitCount(client, owner, repoName),
      githubApi.fetchClosedIssueCount(client, owner, repoName),
      githubApi.fetchContributorCount(client, owner, repoName),
      githubApi.fetchRecentCommits(client, owner, repoName, 100).catch(() => []),
    ]);

    return {
      commitCount,
      closedIssueCount,
      contributorCount,
      activeDays: countActiveDays(recentCommits),
      recentCommits: recentCommits.map((c) => ({
        date: c.commit?.author?.date || c.commit?.committer?.date,
      })),
    };
  });
}

module.exports = { computeRepositoryStats };