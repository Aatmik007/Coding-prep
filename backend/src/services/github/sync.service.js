const encryption = require('../../utils/encryption');
const githubApi = require('./githubApi.service');
const cacheService = require('./cache.service');
const profileSync = require('./profileSync.service');
const repositorySync = require('./repositorySync.service');
const languageSync = require('./languageSync.service');
const contributionsService = require('./contributions.service');
const scoreService = require('./score.service');
const githubAccountModel = require('../../models/githubAccount.model');
const developerScoreModel = require('../../models/developerScore.model');
const ApiError = require('../../utils/ApiError');

const SEARCH_COUNTS_CACHE_TTL_SECONDS = 60 * 60; // 1 hour

// Runs the entire Phase 3 sync pipeline for one connected account, in
// order: profile -> repositories (+ per-repo languages/stats) ->
// aggregated language stats -> contribution calendar -> PR/issue/org
// counts -> Developer Score. Each step persists its own data as it
// completes, so a failure partway through still leaves earlier steps'
// data up to date rather than rolling everything back - a user who hits a
// transient GitHub error still sees whatever synced successfully before
// the failure, instead of a dashboard that reverts to completely empty.
async function syncGitHubAccount(userId) {
  const account = await githubAccountModel.findByUserId(userId);
  if (!account) {
    throw new ApiError(404, 'No GitHub account connected for this user');
  }

  await githubAccountModel.updateSyncStatus(account.id, {
    syncStatus: 'SYNCING',
    lastSyncedAt: account.lastSyncedAt,
    lastSyncError: null,
  });

  try {
    const accessToken = encryption.decrypt(account.accessTokenEncrypted);
    const client = githubApi.createGitHubClient(accessToken);

    const profile = await profileSync.syncProfile(account.id, client);
    const username = profile.login;

    const { repositories, languageBytesByName, recentCommitDates } = await repositorySync.syncRepositories(
      client,
      account.id
    );

    await languageSync.syncLanguages(account.id, languageBytesByName);

    const dailyContributions = await contributionsService.syncContributions(account.id, accessToken);

    const [pullRequestCount, issueCount, organizations] = await Promise.all([
      cacheService.withCache(`github:prCount:${account.id}`, SEARCH_COUNTS_CACHE_TTL_SECONDS, () =>
        githubApi.fetchPullRequestCount(client, username)
      ),
      cacheService.withCache(`github:issueCount:${account.id}`, SEARCH_COUNTS_CACHE_TTL_SECONDS, () =>
        githubApi.fetchIssueCount(client, username)
      ),
      cacheService.withCache(`github:orgs:${account.id}`, SEARCH_COUNTS_CACHE_TTL_SECONDS, () =>
        githubApi.fetchOrganizations(client)
      ),
    ]);

    const contributionAnalytics = contributionsService.computeContributionAnalytics(
      dailyContributions,
      recentCommitDates
    );

    const totalStars = repositories.reduce((sum, r) => sum + r.stargazersCount, 0);

    const score = scoreService.computeDeveloperScore({
      totalContributions: contributionAnalytics.total,
      currentStreak: contributionAnalytics.currentStreak,
      weeklyBreakdown: contributionAnalytics.weekly,
      repositories,
      totalStars,
      pullRequestCount,
      issueCount,
      orgsCount: organizations.length,
    });

    await developerScoreModel.create(account.id, {
      totalScore: score.totalScore,
      contributionsScore: score.contributionsScore,
      repoQualityScore: score.repoQualityScore,
      starsScore: score.starsScore,
      pullRequestScore: score.pullRequestScore,
      issueScore: score.issueScore,
      openSourceScore: score.openSourceScore,
      consistencyScore: score.consistencyScore,
      diversityScore: score.diversityScore,
    });

    await githubAccountModel.updateSyncStatus(account.id, {
      syncStatus: 'COMPLETED',
      lastSyncedAt: new Date(),
      lastSyncError: null,
    });

    return { status: 'COMPLETED' };
  } catch (error) {
    await githubAccountModel.updateSyncStatus(account.id, {
      syncStatus: 'FAILED',
      lastSyncedAt: account.lastSyncedAt,
      lastSyncError: error.message?.slice(0, 500) || 'Unknown sync error',
    });
    throw error;
  }
}

module.exports = { syncGitHubAccount };