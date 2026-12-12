// controllers/movieController.js – the HTTP layer for Movies.
// A Controller reads the request, calls the Model, and decides the
// status code, headers and JSON response. It contains no SQL and no body
// validation: when a Controller runs, validateMovieId has already put the
// id in res.locals.movieId and validateMovie (Joi) has already checked req.body.
import * as Movie from "../models/movieModel.js";

function sendError(res, status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return res.status(status).json({ error });
}

const sendMovieNotFound = (res) =>
  sendError(res, 404, "MOVIE_NOT_FOUND", "Movie not found");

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
  const movie = await Movie.create(req.body);
  res.location(`/movies/${movie.id}`).status(201).json(movie);
}

// PUT /movies/:id -> 200 or 404 (all fields are replaced)
export async function replaceMovie(req, res) {
  const movie = await Movie.replace(res.locals.movieId, req.body);
  if (!movie) return sendMovieNotFound(res);
  res.json(movie);
}

// PATCH /movies/:id -> 200 or 404 (only the sent fields change)
export async function updateMovie(req, res) {
  const movie = await Movie.update(res.locals.movieId, req.body);
  if (!movie) return sendMovieNotFound(res);
  res.json(movie);
}

// DELETE /movies/:id -> 204 (no body) or 404
export async function deleteMovie(req, res) {
  const deleted = await Movie.remove(res.locals.movieId);
  if (!deleted) return sendMovieNotFound(res);
  res.status(204).end();
}
