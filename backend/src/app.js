const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const passport = require('./config/passport');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// helmet sets a range of security-related HTTP headers (X-Content-Type-Options,
// X-Frame-Options, etc.) with sane defaults, closing off several classes of
// browser-side attacks with one line.
app.use(helmet());

// CORS: only the configured frontend origin may call this API, and
// `credentials: true` is required for the browser to send/receive the
// httpOnly refresh-token cookie cross-origin (frontend on :5173, backend
// on :5000 during development).
app.use(cors({ origin: env.clientUrl, credentials: true }));

app.use(express.json()); // parses application/json request bodies into req.body
app.use(cookieParser()); // parses the Cookie header into req.cookies
app.use(passport.initialize()); // wires Passport's strategies into Express without server-side sessions

if (env.nodeEnv === 'development') {
  app.use(morgan('dev')); // logs each request method/path/status/time to the console
}

app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

app.use('/api/v1', routes);

// Order matters: notFound only runs if no route above matched, and
// errorHandler must be the very last app.use() call so it catches errors
// from every route and from notFound itself.
app.use(notFound);
app.use(errorHandler);

module.exports = app;