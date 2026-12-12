// middleware/errorHandler.js – the central error handler, registered last.
// Express knows it is an error handler because it has 4 parameters.
// Express 5 sends rejected promises from async Controllers here automatically.
function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } });
}

// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  // Broken JSON in the request body is the client's mistake
  if (err.type === "entity.parse.failed") {
    return sendError(res, 400, "INVALID_JSON", "Request body is not valid JSON");
  }

  // Log the real error on the server, but never send SQL details,
  // table names or passwords to the client.
  console.error("Error:", err.code || "", err.message);

  // PostgreSQL is not running or cannot be reached
  if (["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "57P03"].includes(err.code)) {
    return sendError(res, 503, "DATABASE_UNAVAILABLE", "The database is not available");
  }

  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected server error occurred");
}
