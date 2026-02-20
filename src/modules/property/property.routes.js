const express = require('express');
const propertyController = require('./property.controller');
const { authenticate, optionalAuthenticate } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/rbac.middleware');

const router = express.Router();

// GET /api/properties - Public (but filtered by role if authenticated)
// TENANT: only APPROVED
// OWNER: their own properties
// ADMIN/MANAGER: all properties
// Unauthenticated: only APPROVED
router.get('/', optionalAuthenticate, propertyController.getProperties);

// GET /api/properties/:id - Public (but filtered by role if authenticated)
// Unauthenticated: only APPROVED
router.get('/:id', optionalAuthenticate, propertyController.getPropertyById);

// POST /api/properties - OWNER only
router.post(
  '/',
  authenticate,
  authorizeRoles('OWNER'),
  propertyController.createProperty
);

// PATCH /api/properties/:id/approve - ADMIN only
router.patch(
  '/:id/approve',
  authenticate,
  authorizeRoles('ADMIN'),
  propertyController.approveProperty
);

module.exports = router;
