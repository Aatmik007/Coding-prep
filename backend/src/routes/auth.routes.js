const express = require('express');
const passport = require('../config/passport');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/authenticate');
const validate = require('../middlewares/validate');
const { registerSchema, loginSchema } = require('../utils/auth.schemas');

const router = express.Router();

// ---- Password-based auth ----
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.getMe);

// ---- Google OAuth ----
// Step 1: browser is sent here, which Passport turns into a redirect to
// Google's consent screen. `session: false` because this API is stateless.
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);
// Step 2: Google redirects back here with the auth code; Passport
// exchanges it for a profile and calls authController.oauthCallback.
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  authController.oauthCallback
);

// ---- GitHub OAuth (same pattern as Google) ----
router.get('/github', passport.authenticate('github', { scope: ['user:email'], session: false }));
router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: '/login' }),
  authController.oauthCallback
);

module.exports = router;