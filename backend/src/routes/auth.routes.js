const express = require('express');
const passport = require('../config/passport');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/authenticate');
const validate = require('../middlewares/validate');
const verifyCsrf = require('../middlewares/csrf');
const { authRateLimiter } = require('../middlewares/rateLimiter');
const {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../utils/auth.schemas');

const router = express.Router();

// ---- Password-based auth ----
// authRateLimiter guards the endpoints most attractive to automated abuse:
// credential stuffing against /login, mass account creation against
// /register, and email-bombing / enumeration probing against
// /forgot-password and /reset-password.
router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);

// verifyCsrf runs on /refresh and /logout because both authenticate purely
// from the ambient refreshToken cookie - see middlewares/csrf.js.
router.post('/refresh', verifyCsrf, authController.refresh);
router.post('/logout', verifyCsrf, authController.logout);

// logout-all requires a Bearer access token (authenticate), which a
// cross-site attacker cannot forge, so it does not need verifyCsrf.
router.post('/logout-all', authenticate, authController.logoutAll);

router.get('/me', authenticate, authController.getMe);

// ---- Email verification ----
router.post('/email/verify/resend', authenticate, authController.resendVerification);
router.post('/email/verify', validate(verifyEmailSchema), authController.verifyEmail);

// ---- Password reset ----
router.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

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