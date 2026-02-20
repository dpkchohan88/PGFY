const db = require('../../config/db');
const { generateOtp, saveOtp, verifyOtp } = require('../../utils/otp.util');
const { signToken } = require('../../utils/jwt.util');

/**
 * Expected users table schema (PostgreSQL):
 *
 * CREATE TYPE user_role AS ENUM ('OWNER', 'TENANT', 'ADMIN', 'MANAGER');
 *
 * CREATE TABLE users (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   mobile TEXT UNIQUE NOT NULL,
 *   role user_role NOT NULL DEFAULT 'TENANT',
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 *   deleted_at TIMESTAMPTZ
 * );
 */

const DEFAULT_ROLE = 'TENANT';

const findUserByMobile = async (mobile) => {
  const query = `
    SELECT id, mobile, role, created_at, deleted_at
    FROM users
    WHERE mobile = $1
    LIMIT 1
  `;
  const { rows } = await db.query(query, [mobile]);
  return rows[0] || null;
};

const findUserById = async (id) => {
  const query = `
    SELECT id, mobile, role, created_at, deleted_at
    FROM users
    WHERE id = $1
    LIMIT 1
  `;
  const { rows } = await db.query(query, [id]);
  return rows[0] || null;
};

const createUserWithMobile = async (mobile) => {
  const query = `
    INSERT INTO users (mobile, role)
    VALUES ($1, $2)
    RETURNING id, mobile, role, created_at, deleted_at
  `;
  const { rows } = await db.query(query, [mobile, DEFAULT_ROLE]);
  return rows[0];
};

const requestOtpForMobile = async (mobile) => {
  const otp = generateOtp();
  await saveOtp(mobile, otp);

  // In production, send OTP via SMS provider here instead of returning it.
  return { otp };
};

const verifyOtpAndLogin = async ({ mobile, otp }) => {
  const isValid = await verifyOtp(mobile, otp);
  if (!isValid) {
    const error = new Error('Invalid or expired OTP');
    error.statusCode = 400;
    error.code = 'INVALID_OTP';
    throw error;
  }

  let user = await findUserByMobile(mobile);
  if (!user) {
    user = await createUserWithMobile(mobile);
  }

  const payload = {
    sub: user.id,
    role: user.role,
  };

  const token = signToken(payload);

  return {
    token,
    user: {
      id: user.id,
      mobile: user.mobile,
      role: user.role,
      created_at: user.created_at,
      deleted_at: user.deleted_at,
    },
  };
};

module.exports = {
  requestOtpForMobile,
  verifyOtpAndLogin,
  findUserById,
};
