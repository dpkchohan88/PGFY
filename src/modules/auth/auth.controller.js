const {
  requestOtpSchema,
  verifyOtpSchema,
} = require('./auth.schema');
const authService = require('./auth.service');

// Standardized responses
const sendSuccess = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
  });
};

const requestOtp = async (req, res, next) => {
  try {
    const parsed = requestOtpSchema.parse(req.body);
    const result = await authService.requestOtpForMobile(parsed.mobile);

    return sendSuccess(
      res,
      {
        message: 'OTP sent successfully.',
        otp: process.env.NODE_ENV === 'production' ? undefined : result.otp,
      },
      200
    );
  } catch (err) {
    return next(err);
  }
};

const verifyOtp = async (req, res, next) => {
  try {
    const parsed = verifyOtpSchema.parse(req.body);
    const result = await authService.verifyOtpAndLogin(parsed);
    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
};

const me = async (req, res, next) => {
  try {
    return sendSuccess(res, { user: req.user }, 200);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  requestOtp,
  verifyOtp,
  me,
};
