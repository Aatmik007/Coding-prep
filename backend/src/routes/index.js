const express = require('express');
const authRoutes = require('./auth.routes');

const router = express.Router();

// Versioning the API now (/api/v1/...) means Phase 5+ can introduce
// breaking changes behind /api/v2 later without touching every existing
// client integration.
router.use('/auth', authRoutes);

module.exports = router;