const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const authRoutes = require('./modules/auth/auth.routes');
const propertyRoutes = require('./modules/property/property.routes');
const bookingRoutes = require('./modules/booking/booking.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

// Security middleware
app.use(helmet());

// CORS middleware
const isProduction = process.env.NODE_ENV === 'production';

let corsOrigin;
if (isProduction) {
  corsOrigin = process.env.CORS_ORIGIN;
  if (!corsOrigin) {
    throw new Error('CORS_ORIGIN environment variable is required in production');
  }
} else {
  // Development: allow localhost only
  corsOrigin = (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }
    const allowedOrigins = [
      /^https?:\/\/localhost(:\d+)?$/,
      /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
    ];
    const isAllowed = allowedOrigins.some((pattern) => pattern.test(origin));
    callback(null, isAllowed);
  };
}

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use(
  morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev')
);

// Health check
app.get('/health', (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);

// Dev-only routes (only in development)
if (process.env.NODE_ENV !== 'production') {
  const devRoutes = require('./modules/dev/dev.routes');
  app.use('/api/dev', devRoutes);
}

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

module.exports = app;
