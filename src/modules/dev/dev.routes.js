const express = require('express');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const propertyService = require('../property/property.service');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

// Dev schema for creating property (includes userId and role)
const devCreatePropertySchema = z.object({
  userId: z.string().uuid('Invalid userId format'),
  role: z.enum(['OWNER', 'TENANT', 'ADMIN', 'MANAGER']),
  title: z.string().min(5).max(200),
  description: z.string().min(20).max(2000),
  address: z.string().min(10).max(500),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode (must be 6 digits)'),
});

// GET /api/dev/token/:userId/:role
// Dev-only route for generating JWT tokens
router.get('/token/:userId/:role', (req, res) => {
  const { userId, role } = req.params;

  // Validate role
  const validRoles = ['OWNER', 'TENANT', 'ADMIN', 'MANAGER'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ROLE',
        message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
      },
    });
  }

  // Generate JWT token with 1 day expiry
  const payload = {
    sub: userId,
    role: role,
  };

  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });

  return res.status(200).json({
    success: true,
    data: { token },
  });
});

// POST /api/dev/create-property
// Dev-only route for creating properties
router.post('/create-property', async (req, res, next) => {
  try {
    // Validate request body
    const parsed = devCreatePropertySchema.parse(req.body);
    const { userId, role, ...propertyData } = parsed;

    // Generate JWT internally (for context, though not strictly needed here)
    const payload = {
      sub: userId,
      role: role,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });

    // Use existing property service to create property
    const property = await propertyService.createProperty(userId, propertyData);

    return res.status(201).json({
      success: true,
      data: {
        property,
        message: 'Property created successfully. Waiting for admin approval.',
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
