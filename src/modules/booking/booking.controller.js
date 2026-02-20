const {
  createBookingSchema,
  getBookingsQuerySchema,
  updateBookingStatusSchema,
  bookingIdParamSchema,
} = require('./booking.schema');
const bookingService = require('./booking.service');

const sendSuccess = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
  });
};

const createBooking = async (req, res, next) => {
  try {
    const parsed = createBookingSchema.parse(req.body);

    const booking = await bookingService.createBooking(req.user.id, parsed);

    return sendSuccess(
      res,
      {
        booking,
        message: 'Booking created successfully',
      },
      201
    );
  } catch (err) {
    return next(err);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const booking = await bookingService.getBookingById(
      id,
      req.user.id,
      req.user.role
    );

    return sendSuccess(res, { booking });
  } catch (err) {
    return next(err);
  }
};

const getBookings = async (req, res, next) => {
  try {
    const parsed = getBookingsQuerySchema.parse(req.query);
    const result = await bookingService.getBookings(
      parsed,
      req.user.id,
      req.user.role
    );

    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
};

const updateBookingStatus = async (req, res, next) => {
  try {
    // Validate bookingId param
    const { id } = bookingIdParamSchema.parse(req.params);
    // Validate status in body
    const { status } = updateBookingStatusSchema.parse(req.body);

    const booking = await bookingService.updateBookingStatus(
      id,
      req.user.id,
      req.user.role,
      status
    );

    return sendSuccess(res, {
      booking,
      message: `Booking ${status.toLowerCase()} successfully`,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createBooking,
  getBookingById,
  getBookings,
  updateBookingStatus,
};

