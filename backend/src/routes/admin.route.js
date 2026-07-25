const express = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

// Every route in this file is mounted behind BOTH authenticate (must be
// logged in) and authorize('ADMIN') (must specifically be an admin) - see
// middlewares/authorize.js for how the role check works.
router.get('/users', authenticate, authorize('ADMIN'), adminController.listUsers);

module.exports = router;