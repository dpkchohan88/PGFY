const express = require('express');
const bookingController = require('./booking.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/rbac.middleware');

const router = express.Router();

// POST /api/bookings - TENANT only
router.post(
  '/',
  authenticate,
  authorizeRoles('TENANT'),
  bookingController.createBooking
);

// GET /api/bookings - role-filtered
router.get('/', authenticate, bookingController.getBookings);

// GET /api/bookings/:id - role-filtered
router.get('/:id', authenticate, bookingController.getBookingById);

// PATCH /api/bookings/:id/status - Update booking status
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('TENANT', 'OWNER', 'ADMIN', 'MANAGER'),
  bookingController.updateBookingStatus
);

module.exports = router;

