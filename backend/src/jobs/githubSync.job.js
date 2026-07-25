const githubAccountModel = require('../models/githubAccount.model');
const analyticsCacheModel = require('../models/analyticsCache.model');
const syncService = require('../services/github/sync.service');

const SYNC_INTERVAL_HOURS = 24;
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // check hourly for anyone due
const DELAY_BETWEEN_ACCOUNTS_MS = 3000; // stagger syncs so many accounts never hit GitHub in a burst

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// A real queue system (BullMQ + Redis) is already on the roadmap for
// Phase 6's background-jobs work. Until then, this in-process interval is
// a deliberately simple stand-in: it runs inside the same Node process as
// the API server, checks hourly for any account whose last successful
// sync is more than 24 hours old (or that has never synced), and syncs
// them one at a time with a short delay between each. The public
// behavior - "GitHub data refreshes automatically about once a day" - is
// identical either way, so swapping this for a real job queue later is an
// internal implementation change, not an API change.
async function runDueSyncs() {
  const cutoff = new Date(Date.now() - SYNC_INTERVAL_HOURS * 60 * 60 * 1000);
  const dueAccounts = await githubAccountModel.findAccountsNeedingSync(cutoff);

  for (const account of dueAccounts) {
    try {
      console.log(`[github-sync-job] syncing account ${account.id} (user ${account.userId})`);
      await syncService.syncGitHubAccount(account.userId);
    } catch (error) {
      // One account failing (e.g. a revoked token) must never stop the
      // rest of the batch from being processed.
      console.error(`[github-sync-job] sync failed for account ${account.id}:`, error.message);
    }
    await sleep(DELAY_BETWEEN_ACCOUNTS_MS);
  }

  await analyticsCacheModel.deleteExpired();
}

let intervalHandle = null;

function startGitHubSyncJob() {
  if (intervalHandle) return; // never register the interval twice

  // Run once shortly after boot (so a server restart doesn't wait a full
  // hour before the first check), then on the regular hourly cadence.
  setTimeout(() => {
    runDueSyncs().catch((err) => console.error('[github-sync-job] initial run failed:', err.message));
  }, 30 * 1000);

  intervalHandle = setInterval(() => {
    runDueSyncs().catch((err) => console.error('[github-sync-job] scheduled run failed:', err.message));
  }, CHECK_INTERVAL_MS);
}

function stopGitHubSyncJob() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}

module.exports = { startGitHubSyncJob, stopGitHubSyncJob, runDueSyncs };