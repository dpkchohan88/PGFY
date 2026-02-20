const { z } = require('zod');

const mobileRegex = /^[6-9]\d{9}$/;

const requestOtpSchema = z.object({
  mobile: z.string().regex(mobileRegex, 'Invalid Indian mobile number'),
});

const verifyOtpSchema = z.object({
  mobile: z.string().regex(mobileRegex, 'Invalid Indian mobile number'),
  otp: z.string().length(6),
});

module.exports = {
  requestOtpSchema,
  verifyOtpSchema,
};
