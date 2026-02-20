const db = require('../../config/db');

/**
 * Bookings table schema:
 * - id UUID
 * - property_id UUID (references properties)
 * - tenant_id UUID (references users)
 * - start_date DATE
 * - end_date DATE
 * - total_price NUMERIC(10,2)
 * - status booking_status ENUM('PENDING', 'CONFIRMED', 'CANCELLED')
 * - created_at TIMESTAMPTZ
 * - updated_at TIMESTAMPTZ
 */

const createBooking = async (tenantId, data) => {
  const { propertyId, startDate, endDate, totalPrice } = data;

  if (new Date(startDate) >= new Date(endDate)) {
    const error = new Error('Invalid date range');
    error.statusCode = 400;
    error.code = 'INVALID_DATE_RANGE';
    throw error;
  }

  const conflictQuery = `
    SELECT 1
    FROM bookings
    WHERE property_id = $1
      AND status IN ('PENDING'::booking_status, 'CONFIRMED'::booking_status)
      AND NOT (
        end_date < $2::date
        OR start_date > $3::date
      )
    LIMIT 1
  `;

  const { rows: conflictRows } = await db.query(conflictQuery, [
    propertyId,
    startDate,
    endDate,
  ]);

  if (conflictRows.length > 0) {
    const error = new Error('Property is already booked for selected dates.');
    error.statusCode = 400;
    error.code = 'BOOKING_DATE_CONFLICT';
    throw error;
  }

  const insertQuery = `
    INSERT INTO bookings (
      property_id,
      tenant_id,
      start_date,
      end_date,
      total_price
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING
      id,
      property_id,
      tenant_id,
      start_date,
      end_date,
      total_price,
      status,
      created_at,
      updated_at
  `;

  const { rows } = await db.query(insertQuery, [
    propertyId,
    tenantId,
    startDate,
    endDate,
    totalPrice,
  ]);

  return rows[0];
};

const getBookingById = async (bookingId, userId, role) => {
  let query = `
    SELECT
      id,
      property_id,
      tenant_id,
      start_date,
      end_date,
      total_price,
      status,
      created_at,
      updated_at
    FROM bookings
    WHERE id = $1
  `;
  const params = [bookingId];

  // Role-based visibility:
  // - TENANT: only their own bookings
  // - ADMIN/MANAGER: all
  // - OWNER: (not implemented yet)
  if (role === 'TENANT') {
    query += ' AND tenant_id = $2';
    params.push(userId);
  }

  const { rows } = await db.query(query, params);

  if (rows.length === 0) {
    const error = new Error('Booking not found');
    error.statusCode = 404;
    error.code = 'BOOKING_NOT_FOUND';
    throw error;
  }

  return rows[0];
};

const getBookings = async (filters, userId, role) => {
  const { status, page = 1, limit = 20 } = filters;

  let query = `
    SELECT
      id,
      property_id,
      tenant_id,
      start_date,
      end_date,
      total_price,
      status,
      created_at,
      updated_at
    FROM bookings
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 0;

  // Role filter
  if (role === 'TENANT') {
    query += ` AND tenant_id = $${++paramIndex}`;
    params.push(userId);
  }

  // Status filter
  if (status) {
    query += ` AND status = $${++paramIndex}::booking_status`;
    params.push(status);
  }

  // Ordering and pagination
  query += ' ORDER BY created_at DESC';

  const offset = (page - 1) * limit;
  query += ` LIMIT $${++paramIndex} OFFSET $${++paramIndex}`;
  params.push(limit, offset);

  const { rows } = await db.query(query, params);

  return {
    bookings: rows,
    pagination: {
      page,
      limit,
      // total can be added later
    },
  };
};

const updateBookingStatus = async (bookingId, userId, role, newStatus) => {
  const getBookingQuery = `
    SELECT
      b.id,
      b.status,
      b.tenant_id,
      b.property_id,
      p.owner_id
    FROM bookings b
    JOIN properties p ON b.property_id = p.id
    WHERE b.id = $1
  `;
  const { rows: bookingRows } = await db.query(getBookingQuery, [bookingId]);

  if (bookingRows.length === 0) {
    const error = new Error('Booking not found');
    error.statusCode = 404;
    error.code = 'BOOKING_NOT_FOUND';
    throw error;
  }

  const booking = bookingRows[0];
  const currentStatus = booking.status;

  if (role === 'TENANT') {
    if (newStatus === 'CANCELLED') {
      if (currentStatus !== 'PENDING') {
        const error = new Error(
          'Cannot cancel booking. Only PENDING bookings can be cancelled.'
        );
        error.statusCode = 400;
        error.code = 'INVALID_STATUS_TRANSITION';
        throw error;
      }
      if (booking.tenant_id !== userId) {
        const error = new Error('You can only cancel your own bookings');
        error.statusCode = 403;
        error.code = 'FORBIDDEN_ACTION';
        throw error;
      }
    } else if (newStatus === 'CONFIRMED') {
      const error = new Error('TENANT cannot confirm bookings');
      error.statusCode = 403;
      error.code = 'FORBIDDEN_ACTION';
      throw error;
    }
  } else if (role === 'OWNER') {
    if (newStatus === 'CONFIRMED') {
      if (currentStatus !== 'PENDING') {
        const error = new Error(
          'Cannot confirm booking. Only PENDING bookings can be confirmed.'
        );
        error.statusCode = 400;
        error.code = 'INVALID_STATUS_TRANSITION';
        throw error;
      }
      if (booking.owner_id !== userId) {
        const error = new Error(
          'You can only confirm bookings for your own properties'
        );
        error.statusCode = 403;
        error.code = 'FORBIDDEN_ACTION';
        throw error;
      }
    } else if (newStatus === 'CANCELLED') {
      const error = new Error('OWNER cannot cancel bookings');
      error.statusCode = 403;
      error.code = 'FORBIDDEN_ACTION';
      throw error;
    }
  }
  // ADMIN/MANAGER: allowed regardless of current status

  if (currentStatus === newStatus) {
    const error = new Error(`Booking is already ${newStatus}`);
    error.statusCode = 400;
    error.code = 'INVALID_STATUS_TRANSITION';
    throw error;
  }

  const updateQuery = `
    UPDATE bookings
    SET
      status = $1::booking_status,
      updated_at = now()
    WHERE id = $2
    RETURNING
      id,
      property_id,
      tenant_id,
      start_date,
      end_date,
      total_price,
      status,
      created_at,
      updated_at
  `;

  const { rows } = await db.query(updateQuery, [newStatus, bookingId]);
  return rows[0];
};

module.exports = {
  createBooking,
  getBookingById,
  getBookings,
  updateBookingStatus,
};
