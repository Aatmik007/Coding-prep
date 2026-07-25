const app = require('./app');
const env = require('./config/env');
const { startGitHubSyncJob } = require('./jobs/githubSync.job');

app.listen(env.port, () => {
  console.log(`API server running on http://localhost:${env.port}`);
  startGitHubSyncJob();
});