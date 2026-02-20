const { z } = require('zod');

const createBookingSchema = z.object({
  propertyId: z.string().uuid('Invalid propertyId format'),
  startDate: z.string().date('Invalid startDate'),
  endDate: z.string().date('Invalid endDate'),
  totalPrice: z
    .number({
      invalid_type_error: 'totalPrice must be a number',
    })
    .positive('totalPrice must be positive'),
});

const getBookingsQuerySchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED']).optional(),
  page: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'CANCELLED'], {
    errorMap: () => ({ message: 'Status must be CONFIRMED or CANCELLED' }),
  }),
});

const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid bookingId format'),
});

module.exports = {
  createBookingSchema,
  getBookingsQuerySchema,
  updateBookingStatusSchema,
  bookingIdParamSchema,
};

