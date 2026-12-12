// controllers/movieController.js – the HTTP layer for Movies.
// A Controller reads the request, calls the Model, and decides the
// status code, headers and JSON response. It contains no SQL.
import * as Movie from "../models/movieModel.js";

function sendError(res, status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return res.status(status).json({ error });
}

const sendMovieNotFound = (res) =>
  sendError(res, 404, "MOVIE_NOT_FOUND", "Movie not found");

// ---------------------------------------------------------------------------
// Request body validation (same rules as Week 4). This moves to Joi later.
// ---------------------------------------------------------------------------
function getBody(req) {
  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {};
  }
  return body;
}

function validateMovieBody(body, partial = false) {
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
        body[field].trim().length > 200)
    ) {
      errors.push(`${field} must be a non-empty string (max 200 characters)`);
    }
  }
  if (!partial && body.year === undefined) {
    errors.push("year is required");
  }
  if (
    body.year !== undefined &&
    (!Number.isInteger(body.year) || body.year < 1888 || body.year > maximumYear)
  ) {
    errors.push(`year must be an integer between 1888 and ${maximumYear}`);
  }
  if (partial && !["title", "director", "year"].some((f) => body[f] !== undefined)) {
    errors.push("body must contain at least one of: title, director, year");
  }
  return errors;
}

function cleanMovie(body) {
  const movie = {};
  for (const field of ["title", "director", "year"]) {
    if (body[field] !== undefined) {
      movie[field] = typeof body[field] === "string" ? body[field].trim() : body[field];
    }
  }
  return movie;
}

// ---------------------------------------------------------------------------
// Query parameters for GET /movies: ?director=&year=&minYear=&sortBy=
// ---------------------------------------------------------------------------
function readFilters(query) {
  const { director, year, minYear, sortBy = "id" } = query;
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
  if (typeof sortBy !== "string" || !Movie.sortOptions.includes(sortBy)) {
    errors.push(`sortBy must be one of: ${Movie.sortOptions.join(", ")}`);
  }

  const filters = {
    director: director?.trim(),
    year: year === undefined ? undefined : Number(year),
    minYear: minYear === undefined ? undefined : Number(minYear),
    sortBy,
  };
  return { errors, filters };
}

// ---------------------------------------------------------------------------
// Controller functions (one per endpoint)
// ---------------------------------------------------------------------------

// GET /movies -> 200
export async function getMovies(req, res) {
  const { errors, filters } = readFilters(req.query);
  if (errors.length > 0) {
    return sendError(res, 400, "INVALID_QUERY_PARAMETER", "Query parameters are invalid", errors);
  }
  const movies = await Movie.findAll(filters);
  res.json(movies);
}

// GET /movies/:id -> 200 or 404
export async function getMovieById(req, res) {
  const movie = await Movie.findById(res.locals.movieId);
  if (!movie) return sendMovieNotFound(res);
  res.json(movie);
}

// POST /movies -> 201 + Location header
export async function addMovie(req, res) {
  const body = getBody(req);
  const errors = validateMovieBody(body);
  if (errors.length > 0) {
    return sendError(res, 400, "VALIDATION_ERROR", "Movie data is invalid", errors);
  }
  const movie = await Movie.create(cleanMovie(body));
  res.location(`/movies/${movie.id}`).status(201).json(movie);
}

// PUT /movies/:id -> 200 or 404 (all fields are replaced)
export async function replaceMovie(req, res) {
  const body = getBody(req);
  const errors = validateMovieBody(body);
  if (errors.length > 0) {
    return sendError(res, 400, "VALIDATION_ERROR", "Movie data is invalid", errors);
  }
  const movie = await Movie.replace(res.locals.movieId, cleanMovie(body));
  if (!movie) return sendMovieNotFound(res);
  res.json(movie);
}

// PATCH /movies/:id -> 200 or 404 (only the sent fields change)
export async function updateMovie(req, res) {
  const body = getBody(req);
  const errors = validateMovieBody(body, true);
  if (errors.length > 0) {
    return sendError(res, 400, "VALIDATION_ERROR", "Movie data is invalid", errors);
  }
  const movie = await Movie.update(res.locals.movieId, cleanMovie(body));
  if (!movie) return sendMovieNotFound(res);
  res.json(movie);
}

// DELETE /movies/:id -> 204 (no body) or 404
export async function deleteMovie(req, res) {
  const deleted = await Movie.remove(res.locals.movieId);
  if (!deleted) return sendMovieNotFound(res);
  res.status(204).end();
}
