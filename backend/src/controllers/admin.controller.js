const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const authService = require('../services/auth.service');

// GET /api/v1/admin/users  (protected by authenticate + authorize('ADMIN'))
// Demonstrates the RBAC middleware in practice: only a request whose
// verified access token carries role: 'ADMIN' ever reaches this handler.
const listUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
  const safeUsers = users.map(authService.sanitizeUser);
  res.status(200).json(new ApiResponse(200, 'All users', safeUsers));
});

module.exports = { listUsers };