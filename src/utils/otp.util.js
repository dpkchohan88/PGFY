const crypto = require('crypto');
const redis = require('../config/redis');

const OTP_TTL_SECONDS = Number(process.env.OTP_TTL_SECONDS || 300); // 5 minutes

const generateOtp = (length = 6) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i += 1) {
    otp += digits[Math.floor(crypto.randomInt(0, digits.length))];
  }
  return otp;
};

const buildOtpKey = (identifier) => `otp:${identifier}`;

const saveOtp = async (identifier, otp) => {
  const key = buildOtpKey(identifier);
  await redis.set(key, otp, { ex: OTP_TTL_SECONDS });
};

const verifyOtp = async (identifier, otp) => {
  const key = buildOtpKey(identifier);
  const stored = await redis.get(key);
  if (!stored) return false;
  const isValid = stored === otp;
  if (isValid) {
    await redis.del(key);
  }
  return isValid;
};

module.exports = {
  generateOtp,
  saveOtp,
  verifyOtp,
};
