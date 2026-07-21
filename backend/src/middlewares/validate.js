const ApiError = require('../utils/ApiError');

// Takes a zod schema and returns Express middleware. Keeping validation as
// its own middleware (rather than inline in the controller) means the
// same schema can be reused, and the controller can assume `req.body` is
// already well-formed by the time it runs.
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      return next(new ApiError(400, 'Validation failed', details));
    }
    req.body = result.data; // use the parsed/coerced data going forward
    next();
  };
}

module.exports = validate;