const { z } = require('zod');

const createPropertySchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(20).max(2000),
  address: z.string().min(10).max(500),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode (must be 6 digits)'),
});

const approvePropertySchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
});

const getPropertiesQuerySchema = z.object({
  city: z.string().optional(),
  state: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

module.exports = {
  createPropertySchema,
  approvePropertySchema,
  getPropertiesQuerySchema,
};
