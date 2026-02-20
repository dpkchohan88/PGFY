const {
  createPropertySchema,
  approvePropertySchema,
  getPropertiesQuerySchema,
} = require('./property.schema');
const propertyService = require('./property.service');

// Standardized responses
const sendSuccess = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
  });
};

const createProperty = async (req, res, next) => {
  try {
    const parsed = createPropertySchema.parse(req.body);
    // req.user is set by auth.middleware
    const property = await propertyService.createProperty(req.user.id, parsed);

    return sendSuccess(
      res,
      {
        property,
        message: 'Property created successfully. Waiting for admin approval.',
      },
      201
    );
  } catch (err) {
    return next(err);
  }
};

const approveProperty = async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = approvePropertySchema.parse(req.body);
    // req.user is set by auth.middleware (admin)
    const property = await propertyService.approveProperty(
      id,
      req.user.id,
      parsed.status
    );

    return sendSuccess(res, {
      property,
      message: `Property ${parsed.status.toLowerCase()} successfully.`,
    });
  } catch (err) {
    return next(err);
  }
};

const getPropertyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null;
    const userRole = req.user ? req.user.role : null;
    const property = await propertyService.getPropertyById(id, userId, userRole);

    return sendSuccess(res, { property });
  } catch (err) {
    return next(err);
  }
};

const getProperties = async (req, res, next) => {
  try {
    const parsed = getPropertiesQuerySchema.parse(req.query);
    const userId = req.user ? req.user.id : null;
    const userRole = req.user ? req.user.role : null;
    const result = await propertyService.getProperties(parsed, userId, userRole);

    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createProperty,
  approveProperty,
  getPropertyById,
  getProperties,
};
