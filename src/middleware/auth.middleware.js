const { verifyToken } = require('../utils/jwt.util');
const authService = require('../modules/auth/auth.service');

const sendAuthError = (res, code, message, statusCode) => {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
};

const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (!token || scheme !== 'Bearer') {
      return sendAuthError(res, 'UNAUTHORIZED', 'Missing or invalid token', 401);
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      return sendAuthError(res, 'INVALID_TOKEN', 'Invalid or expired token', 401);
    }

    const user = await authService.findUserById(payload.sub);
    if (!user) {
      return sendAuthError(res, 'USER_NOT_FOUND', 'User not found', 404);
    }

    req.user = {
      id: user.id,
      mobile: user.mobile,
      role: user.role,
      created_at: user.created_at,
      deleted_at: user.deleted_at,
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

// Optional authentication - doesn't fail if no token, but sets req.user if valid
const optionalAuthenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (!token || scheme !== 'Bearer') {
      // No token provided - continue without authentication
      return next();
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      // Invalid token - continue without authentication
      return next();
    }

    const user = await authService.findUserById(payload.sub);
    if (user) {
      req.user = {
        id: user.id,
        mobile: user.mobile,
        role: user.role,
        created_at: user.created_at,
        deleted_at: user.deleted_at,
      };
    }

    return next();
  } catch (err) {
    // On error, continue without authentication
    return next();
  }
};

module.exports = {
  authenticate,
  optionalAuthenticate,
};
