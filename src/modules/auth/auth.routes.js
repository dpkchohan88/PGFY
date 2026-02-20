const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('./auth.controller');
const { authenticate } = require('../../middleware/auth.middleware');

const router = express.Router();

// Rate limiter for OTP requests only
const otpRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5, // 5 requests per IP per window
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many OTP requests',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/request-otp (with rate limiting)
router.post('/request-otp', otpRateLimiter, authController.requestOtp);

// POST /api/auth/verify-otp (no rate limiting)
router.post('/verify-otp', authController.verifyOtp);

// GET /api/auth/me (no rate limiting)
router.get('/me', authenticate, authController.me);

module.exports = router;
