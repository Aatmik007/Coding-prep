const express = require('express');
const authRoutes = require('./auth.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

// Versioning the API now (/api/v1/...) means Phase 5+ can introduce
// breaking changes behind /api/v2 later without touching every existing
// client integration.
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);

module.exports = router;