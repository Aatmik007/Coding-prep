const githubApi = require('./githubApi.service');
const githubAccountModel = require('../../models/githubAccount.model');
const cacheService = require('./cache.service');

const PROFILE_CACHE_TTL_SECONDS = 60 * 60; // 1 hour - profile fields (bio, followers, etc.) change infrequently

// Fetches the authenticated user's GitHub profile (cached for an hour to
// avoid re-fetching identical data on every manual refresh) and writes it
// onto the GitHubAccount row. Returns the raw GitHub profile object so the
// caller (sync.service.js) can reuse `login` (the GitHub username) for the
// repository/PR/issue queries that need it, without fetching it twice.
async function syncProfile(githubAccountId, client) {
  const profile = await cacheService.withCache(
    `github:profile:${githubAccountId}`,
    PROFILE_CACHE_TTL_SECONDS,
    () => githubApi.fetchAuthenticatedUser(client)
  );

  await githubAccountModel.updateProfile(githubAccountId, {
    username: profile.login,
    name: profile.name,
    avatarUrl: profile.avatar_url,
    bio: profile.bio,
    company: profile.company,
    location: profile.location,
    blog: profile.blog,
    followers: profile.followers,
    following: profile.following,
    publicRepos: profile.public_repos,
  });

  return profile;
}

module.exports = { syncProfile };