// middleware/validateMovie.js – runs a Joi schema on req.body.
// validateMovie(schema) RETURNS a middleware function, so the same file
// works for POST/PUT (movieCreateSchema) and PATCH (movieUpdateSchema).
export default function validateMovie(schema) {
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
          message: "Movie data is invalid",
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
