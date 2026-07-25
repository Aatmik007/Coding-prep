const languageStatsModel = require('../../models/languageStats.model');

// Converts a { "JavaScript": 12345, "CSS": 678 } byte map (aggregated
// across every repository during repositorySync.service.js) into
// persisted rows with a computed percentage each, and reports the single
// most-used language by byte count - the two numbers the language chart
// and "most used language" stat need.
async function syncLanguages(githubAccountId, languageBytesByName) {
  const totalBytes = Object.values(languageBytesByName).reduce((sum, b) => sum + b, 0);

  const rows = Object.entries(languageBytesByName)
    .map(([language, bytes]) => ({
      language,
      bytes: BigInt(bytes),
      percentage: totalBytes > 0 ? Math.round((bytes / totalBytes) * 10000) / 100 : 0,
    }))
    .sort((a, b) => Number(b.bytes) - Number(a.bytes));

  await languageStatsModel.replaceAllForAccount(githubAccountId, rows);

  return {
    languages: rows,
    mostUsedLanguage: rows[0]?.language ?? null,
    totalBytes,
  };
}

module.exports = { syncLanguages };