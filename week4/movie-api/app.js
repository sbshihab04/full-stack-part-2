// Load .env first: db.js reads process.env when the Pool is created
require("dotenv").config();

const express = require("express");
const morgan = require("morgan");
const pool = require("./db");

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Week 4: the movies array is gone. All data now lives in the PostgreSQL
// table "movies" (see database.sql). The SQL column is release_year, but the
// API still returns it as "year", so clients see the same JSON as before.
const MOVIE_COLUMNS = `
  id,
  title,
  director,
  release_year AS year
`;

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

// Returns a list of validation errors. partial = true is used by PATCH,
// where missing properties are allowed but provided ones must be valid.
function validateMovie(body, partial = false) {
  const errors = [];
  const maximumYear = new Date().getFullYear() + 5;

  for (const field of ["title", "director"]) {
    if (!partial && body[field] === undefined) {
      errors.push(`${field} is required`);
    }
    if (
      body[field] !== undefined &&
      (typeof body[field] !== "string" ||
        body[field].trim().length === 0 ||
        body[field].trim().length > 200) // VARCHAR(200) in the table
    ) {
      errors.push(`${field} must be a non-empty string (max 200 characters)`);
    }
  }

  if (!partial && body.year === undefined) {
    errors.push("year is required");
  }

  if (
    body.year !== undefined &&
    (!Number.isInteger(body.year) ||
      body.year < 1888 ||
      body.year > maximumYear)
  ) {
    errors.push(`year must be an integer between 1888 and ${maximumYear}`);
  }

  return errors;
}

// In Express 5, req.body is undefined when no JSON body was sent.
// Treat anything that is not a plain JSON object as an empty object.
function getBody(req) {
  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {};
  }
  return body;
}

// Route params are strings. A valid id is a positive whole number that fits
// in a PostgreSQL INTEGER. Returns the number, or null if the id is invalid.
function parseId(idParam) {
  if (!/^\d+$/.test(idParam)) return null;
  const id = Number(idParam);
  if (id < 1 || id > 2147483647) return null;
  return id;
}

// Consistent JSON error responses (same format as Week 2)
function sendError(res, status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return res.status(status).json({ error });
}

const sendValidationError = (res, details) =>
  sendError(res, 400, "VALIDATION_ERROR", "Movie data is invalid", details);
const sendMovieNotFound = (res) =>
  sendError(res, 404, "MOVIE_NOT_FOUND", "Movie not found");
const sendInvalidId = (res) =>
  sendError(res, 400, "INVALID_ID", "Movie id must be a positive integer");
const sendInvalidQuery = (res, details) =>
  sendError(res, 400, "INVALID_QUERY_PARAMETER", "Query parameters are invalid", details);

// ---------------------------------------------------------------------------
// Middleware (runs before the routes)
// ---------------------------------------------------------------------------

app.use(morgan("dev"));
app.use(express.json());

// ---------------------------------------------------------------------------
// Health check: proves that Express can run SQL in PostgreSQL
// ---------------------------------------------------------------------------

app.get("/health/database", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");

    res.json({
      status: "ok",
      databaseTime: result.rows[0].database_time,
    });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------------
// Movie routes
// ---------------------------------------------------------------------------

// Server-side allow-list for sorting. Column names cannot be sent as $1
// parameters, so only these fixed strings can ever become part of the SQL.
const sortColumns = {
  id: "id",
  year: "release_year",
  title: "title",
};

// GET /movies?director=nolan&year=2010&minYear=2000&sortBy=year
app.get("/movies", async (req, res, next) => {
  const { director, year, minYear, sortBy = "id" } = req.query;
  const errors = [];

  if (director !== undefined && (typeof director !== "string" || director.trim() === "")) {
    errors.push("director must be a non-empty string");
  }
  if (year !== undefined && (typeof year !== "string" || !/^\d{1,4}$/.test(year))) {
    errors.push("year must be an integer");
  }
  if (minYear !== undefined && (typeof minYear !== "string" || !/^\d{1,4}$/.test(minYear))) {
    errors.push("minYear must be an integer");
  }
  if (typeof sortBy !== "string" || !Object.hasOwn(sortColumns, sortBy)) {
    errors.push("sortBy must be 'id', 'year' or 'title'");
  }
  if (errors.length > 0) {
    return sendInvalidQuery(res, errors);
  }

  // Build the WHERE part step by step. The values go into the params array
  // and the SQL text only gets the placeholders $1, $2, ...
  const conditions = [];
  const params = [];

  if (director !== undefined) {
    params.push(`%${director.trim()}%`);
    conditions.push(`director ILIKE $${params.length}`); // case-insensitive, partial
  }
  if (year !== undefined) {
    params.push(Number(year));
    conditions.push(`release_year = $${params.length}`);
  }
  if (minYear !== undefined) {
    params.push(Number(minYear));
    conditions.push(`release_year >= $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy = sortColumns[sortBy]; // from the allow-list, never from the client

  try {
    const result = await pool.query(
      `SELECT ${MOVIE_COLUMNS}
       FROM movies
       ${where}
       ORDER BY ${orderBy}, id`,
      params
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// GET /movies/:id -> 200, 400 or 404
app.get("/movies/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return sendInvalidId(res);
  }

  try {
    const result = await pool.query(
      `SELECT ${MOVIE_COLUMNS}
       FROM movies
       WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return sendMovieNotFound(res);
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// POST /movies -> 201 or 400. PostgreSQL creates the id.
app.post("/movies", async (req, res, next) => {
  const body = getBody(req);
  const errors = validateMovie(body);
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  try {
    const result = await pool.query(
      `INSERT INTO movies (title, director, release_year)
       VALUES ($1, $2, $3)
       RETURNING ${MOVIE_COLUMNS}`,
      [body.title.trim(), body.director.trim(), body.year]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// PUT /movies/:id -> replace the whole movie (all fields required)
app.put("/movies/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return sendInvalidId(res);
  }

  const body = getBody(req);
  const errors = validateMovie(body); // partial = false
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  try {
    const result = await pool.query(
      `UPDATE movies
       SET
         title = $1,
         director = $2,
         release_year = $3
       WHERE id = $4
       RETURNING ${MOVIE_COLUMNS}`,
      [body.title.trim(), body.director.trim(), body.year, id]
    );

    if (result.rows.length === 0) {
      return sendMovieNotFound(res);
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// PATCH: API field name -> SQL column name. Only names from this server-side
// list can become part of the SQL text, never a name sent by the client.
const allowedFields = {
  title: "title",
  director: "director",
  year: "release_year",
};

// PATCH /movies/:id -> change only the fields that were sent
app.patch("/movies/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return sendInvalidId(res);
  }

  const body = getBody(req);
  const errors = validateMovie(body, true); // partial = true
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  const setClauses = [];
  const values = [];

  for (const [field, column] of Object.entries(allowedFields)) {
    if (body[field] !== undefined) {
      const value = typeof body[field] === "string" ? body[field].trim() : body[field];
      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  // {} or only unknown fields -> nothing to update
  if (setClauses.length === 0) {
    return sendValidationError(res, [
      "body must contain at least one of: title, director, year",
    ]);
  }

  values.push(id); // the id is always the last placeholder

  try {
    const result = await pool.query(
      `UPDATE movies
       SET ${setClauses.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${MOVIE_COLUMNS}`,
      values
    );

    if (result.rows.length === 0) {
      return sendMovieNotFound(res);
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// DELETE /movies/:id -> 204 (no body) or 404
app.delete("/movies/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return sendInvalidId(res);
  }

  try {
    const result = await pool.query(
      `DELETE FROM movies
       WHERE id = $1
       RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return sendMovieNotFound(res);
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------------
// These must come after all valid routes
// ---------------------------------------------------------------------------

// Unknown route -> 404 JSON
app.use((req, res) => {
  sendError(res, 404, "ROUTE_NOT_FOUND", "The requested route does not exist");
});

// Centralized error handler (4 parameters) -> must be last.
// Every database error arrives here through next(error).
app.use((err, req, res, next) => {
  // Broken JSON in the request body is the client's mistake
  if (err.type === "entity.parse.failed") {
    return sendError(res, 400, "INVALID_JSON", "Request body is not valid JSON");
  }

  // Log the real error on the server, but never send SQL details,
  // table names or credentials to the client.
  console.error("Error:", err.code || "", err.message);

  // PostgreSQL is not running or cannot be reached
  if (["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "57P03"].includes(err.code)) {
    return sendError(res, 503, "DATABASE_UNAVAILABLE", "The database is not available");
  }

  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected server error occurred");
});

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
