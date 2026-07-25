const cacheModel = require('../../models/analyticsCache.model');

// Reads a cached value. Returns null on a miss OR an expired entry -
// callers never have to check expiresAt themselves. We don't bother
// deleting an expired row here (that's deleteExpired()'s job, run
// periodically by the background job) - reading is meant to be cheap and
// side-effect-free.
async function get(key) {
  const row = await cacheModel.findByKey(key);
  if (!row) return null;
  if (row.expiresAt < new Date()) return null;
  return row.value;
}

async function set(key, value, ttlSeconds) {
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  await cacheModel.upsert({ key, value, expiresAt });
}

async function del(key) {
  await cacheModel.deleteByKey(key);
}

// Memoization helper: returns the cached value for `key` if present and
// fresh, otherwise calls `computeFn`, caches its result for `ttlSeconds`,
// and returns it. This is the primary way the GitHub sync service (Module
// 3) avoids re-fetching unchanged data from GitHub's API on every
// dashboard load, which is what actually protects the app from GitHub's
// rate limits in normal day-to-day use.
async function withCache(key, ttlSeconds, computeFn) {
  const cached = await get(key);
  if (cached !== null) return cached;

  const fresh = await computeFn();
  await set(key, fresh, ttlSeconds);
  return fresh;
}

module.exports = { get, set, del, withCache };