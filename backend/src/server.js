const app = require('./app');
const env = require('./config/env');

// Kept separate from app.js so app.js (the Express app itself) can be
// imported by test files (e.g. with supertest) without opening a real
// network port.
app.listen(env.port, () => {
  console.log(`API server running on http://localhost:${env.port}`);
});