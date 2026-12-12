// middleware/validateBody.js – runs a Joi schema on req.body.
// validateBody(schema, message) RETURNS a middleware function, so the same
// code checks Movie bodies and the register/login bodies.
export default function validateBody(schema, message = "Request data is invalid") {
  return (req, res, next) => {
    // Express 5: req.body is undefined when no JSON body was sent
    const { error, value } = schema.validate(req.body ?? {}, {
      abortEarly: false, // collect ALL errors, not only the first one
      errors: { wrap: { label: false } }, // title is required (no quotes)
    });

    if (error) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message,
          details: error.details.map((detail) => ({
            field: detail.path.join(".") || "body",
            message: detail.message,
          })),
        },
      });
    }

    req.body = value; // validated + normalized (e.g. trimmed) data
    next(); // the Controller runs only for valid data
  };
}
