const db = require('../../config/db');

/**
 * Properties table schema:
 * - id UUID
 * - owner_id UUID (references users)
 * - title TEXT
 * - description TEXT
 * - address TEXT
 * - city TEXT
 * - state TEXT
 * - pincode TEXT
 * - status property_status ENUM('PENDING', 'APPROVED', 'REJECTED')
 * - approved_by UUID (references users, nullable)
 * - approved_at TIMESTAMPTZ (nullable)
 * - created_at TIMESTAMPTZ
 * - updated_at TIMESTAMPTZ
 * - deleted_at TIMESTAMPTZ (nullable)
 */

const createProperty = async (ownerId, propertyData) => {
  const { title, description, address, city, state, pincode } = propertyData;

  const query = `
    INSERT INTO properties (owner_id, title, description, address, city, state, pincode)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING 
      id, owner_id, title, description, address, city, state, pincode,
      status, approved_by, approved_at, created_at, updated_at, deleted_at
  `;

  const { rows } = await db.query(query, [
    ownerId,
    title,
    description,
    address,
    city,
    state,
    pincode,
  ]);

  return rows[0];
};

const approveProperty = async (propertyId, adminId, status) => {
  const query = `
    UPDATE properties
    SET 
      status = $2::property_status,
      approved_by = $3,
      approved_at = CASE WHEN $2::property_status = 'APPROVED' THEN now() ELSE NULL END,
      updated_at = now()
    WHERE id = $1 AND deleted_at IS NULL
    RETURNING 
      id, owner_id, title, description, address, city, state, pincode,
      status, approved_by, approved_at, created_at, updated_at, deleted_at
  `;

  const { rows } = await db.query(query, [propertyId, status, adminId]);

  if (rows.length === 0) {
    const error = new Error('Property not found');
    error.statusCode = 404;
    error.code = 'PROPERTY_NOT_FOUND';
    throw error;
  }

  return rows[0];
};

const getPropertyById = async (propertyId, userId = null, userRole = null) => {
  let query = `
    SELECT 
      id, owner_id, title, description, address, city, state, pincode,
      status, approved_by, approved_at, created_at, updated_at, deleted_at
    FROM properties
    WHERE id = $1 AND deleted_at IS NULL
  `;

  const params = [propertyId];

  // Unauthenticated users and TENANT can only see APPROVED properties
  // OWNER can see their own properties regardless of status
  // ADMIN/MANAGER can see all properties
  if (!userRole || userRole === 'TENANT') {
    query += ` AND status = 'APPROVED'`;
  } else if (userRole === 'OWNER' && userId) {
    query += ` AND (status = 'APPROVED' OR owner_id = $2)`;
    params.push(userId);
  }
  // ADMIN and MANAGER can see all, so no additional filter

  const { rows } = await db.query(query, params);

  if (rows.length === 0) {
    const error = new Error('Property not found');
    error.statusCode = 404;
    error.code = 'PROPERTY_NOT_FOUND';
    throw error;
  }

  return rows[0];
};

const getProperties = async (filters = {}, userId = null, userRole = null) => {
  const { city, state, status, page = 1, limit = 20 } = filters;

  let query = `
    SELECT 
      id, owner_id, title, description, address, city, state, pincode,
      status, approved_by, approved_at, created_at, updated_at, deleted_at
    FROM properties
    WHERE deleted_at IS NULL
  `;
  const params = [];
  let paramCount = 0;

  // Apply role-based filtering
  // Unauthenticated users and TENANT can only see APPROVED properties
  if (!userRole || userRole === 'TENANT') {
    query += ` AND status = 'APPROVED'`;
  } else if (userRole === 'OWNER' && userId) {
    query += ` AND owner_id = $${++paramCount}`;
    params.push(userId);
  }
  // ADMIN and MANAGER can see all

  // Apply filters
  if (city) {
    query += ` AND city ILIKE $${++paramCount}`;
    params.push(`%${city}%`);
  }

  if (state) {
    query += ` AND state ILIKE $${++paramCount}`;
    params.push(`%${state}%`);
  }

  if (status) {
    // Only allow status filter for OWNER (their own properties) or ADMIN/MANAGER
    if (userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'MANAGER') {
      query += ` AND status = $${++paramCount}`;
      params.push(status);
    }
  }

  // Order by created_at descending
  query += ` ORDER BY created_at DESC`;

  // Pagination
  const offset = (page - 1) * limit;
  query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
  params.push(limit, offset);

  const { rows } = await db.query(query, params);

  // Get total count for pagination
  let countQuery = `
    SELECT COUNT(*) as total
    FROM properties
    WHERE deleted_at IS NULL
  `;
  const countParams = [];
  let countParamCount = 0;

  if (!userRole || userRole === 'TENANT') {
    countQuery += ` AND status = 'APPROVED'`;
  } else if (userRole === 'OWNER' && userId) {
    countQuery += ` AND owner_id = $${++countParamCount}`;
    countParams.push(userId);
  }

  if (city) {
    countQuery += ` AND city ILIKE $${++countParamCount}`;
    countParams.push(`%${city}%`);
  }

  if (state) {
    countQuery += ` AND state ILIKE $${++countParamCount}`;
    countParams.push(`%${state}%`);
  }

  if (status && (userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'MANAGER')) {
    countQuery += ` AND status = $${++countParamCount}`;
    countParams.push(status);
  }

  const { rows: countRows } = await db.query(countQuery, countParams);
  const total = parseInt(countRows[0].total, 10);

  return {
    properties: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const checkPropertyOwnership = async (propertyId, ownerId) => {
  const query = `
    SELECT id FROM properties
    WHERE id = $1 AND owner_id = $2 AND deleted_at IS NULL
    LIMIT 1
  `;
  const { rows } = await db.query(query, [propertyId, ownerId]);
  return rows.length > 0;
};

module.exports = {
  createProperty,
  approveProperty,
  getPropertyById,
  getProperties,
  checkPropertyOwnership,
};
