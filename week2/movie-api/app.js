const express = require("express");
const morgan = require("morgan");

const app = express();
const PORT = 3000;

// In-memory "database": lives only while the server process runs
let movies = [
  { id: 1, title: "Inception", year: 2010, genre: "Sci-Fi" },
  { id: 2, title: "The Matrix", year: 1999, genre: "Sci-Fi" },
  { id: 3, title: "Parasite", year: 2019, genre: "Thriller" },
  { id: 4, title: "The Godfather", year: 1972, genre: "Crime" },
  { id: 5, title: "Interstellar", year: 2014, genre: "Sci-Fi" },
];

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

// Returns a list of validation errors. partial = true is used by PATCH,
// where missing properties are allowed but provided ones must be valid.
function validateMovie(body, partial = false) {
  const errors = [];
  const maximumYear = new Date().getFullYear() + 5;

  if (!partial && body.title === undefined) {
    errors.push("title is required");
  }

  if (
    body.title !== undefined &&
    (typeof body.title !== "string" || body.title.trim().length === 0)
  ) {
    errors.push("title must be a non-empty string");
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
    errors.push("year must be a valid integer");
  }

  if (!partial && body.genre === undefined) {
    errors.push("genre is required");
  }

  if (
    body.genre !== undefined &&
    (typeof body.genre !== "string" || body.genre.trim().length === 0)
  ) {
    errors.push("genre must be a non-empty string");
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

function findMovie(idParam) {
  const id = Number(idParam); // route params are strings
  return movies.find((m) => m.id === id);
}

// Consistent JSON error responses
function sendValidationError(res, details) {
  return res.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "Movie data is invalid",
      details,
    },
  });
}

function sendMovieNotFound(res) {
  return res.status(404).json({
    error: {
      code: "MOVIE_NOT_FOUND",
      message: "Movie not found",
    },
  });
}

function sendInvalidQuery(res, details) {
  return res.status(400).json({
    error: {
      code: "INVALID_QUERY_PARAMETER",
      message: "Query parameters are invalid",
      details,
    },
  });
}

// ---------------------------------------------------------------------------
// Middleware (runs before the routes)
// ---------------------------------------------------------------------------

// Task 4.2: my own logger. It only prints the method and the URL.
function simpleLogger(req, res, next) {
  console.log(req.method, req.originalUrl);
  next(); // pass the request on to the next middleware / route
}

// Logging: Morgan by default. My simple logger is disabled so that requests
// are not logged twice. Start with "node app.js --simple-logger" to use it
// instead of Morgan.
if (process.argv.includes("--simple-logger")) {
  app.use(simpleLogger);
} else {
  app.use(morgan("dev"));
}

// Reads JSON request bodies into req.body. Registered after the logger:
// if the JSON is broken, express.json() jumps straight to the error handler,
// and a logger placed after it would never see that request.
app.use(express.json());

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// GET /movies?genre=Sci-Fi&minYear=2000&sort=year
app.get("/movies", (req, res) => {
  const { genre, minYear, sort } = req.query;
  const errors = [];

  if (genre !== undefined && (typeof genre !== "string" || genre.trim() === "")) {
    errors.push("genre must be a non-empty string");
  }
  if (minYear !== undefined && (typeof minYear !== "string" || !/^\d+$/.test(minYear))) {
    errors.push("minYear must be an integer");
  }
  if (sort !== undefined && sort !== "year" && sort !== "title") {
    errors.push("sort must be 'year' or 'title'");
  }
  if (errors.length > 0) {
    return sendInvalidQuery(res, errors);
  }

  // Work on a copy so the original array order never changes
  let result = [...movies];

  if (genre !== undefined) {
    const wanted = genre.trim().toLowerCase();
    result = result.filter((m) => m.genre.toLowerCase() === wanted);
  }

  if (minYear !== undefined) {
    const min = Number(minYear);
    result = result.filter((m) => m.year >= min);
  }

  if (sort === "year") {
    result.sort((a, b) => a.year - b.year);
  } else if (sort === "title") {
    result.sort((a, b) => a.title.localeCompare(b.title));
  }

  res.status(200).json(result);
});

// GET /movies/:id -> 200 or 404
app.get("/movies/:id", (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) {
    return sendMovieNotFound(res);
  }
  res.status(200).json(movie);
});

// POST /movies -> 201 or 400
app.post("/movies", (req, res) => {
  const body = getBody(req);
  const errors = validateMovie(body);
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  // New id = biggest existing id + 1 (safe even after deletes)
  const newId = movies.length > 0 ? Math.max(...movies.map((m) => m.id)) + 1 : 1;
  const newMovie = {
    id: newId,
    title: body.title.trim(),
    year: body.year,
    genre: body.genre.trim(),
  };

  movies.push(newMovie);
  res.status(201).json(newMovie);
});

// PUT /movies/:id -> replace the whole movie (all fields required)
app.put("/movies/:id", (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) {
    return sendMovieNotFound(res);
  }

  const body = getBody(req);
  const errors = validateMovie(body); // partial = false
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  // Replace every editable field, keep the id
  const replaced = {
    id: movie.id,
    title: body.title.trim(),
    year: body.year,
    genre: body.genre.trim(),
  };
  movies = movies.map((m) => (m.id === movie.id ? replaced : m));

  res.status(200).json(replaced);
});

// PATCH /movies/:id -> change only the fields that were sent
app.patch("/movies/:id", (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) {
    return sendMovieNotFound(res);
  }

  const body = getBody(req);
  const errors = validateMovie(body, true); // partial = true
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  // Check for undefined, not truthy/falsy
  if (body.title !== undefined) movie.title = body.title.trim();
  if (body.year !== undefined) movie.year = body.year;
  if (body.genre !== undefined) movie.genre = body.genre.trim();

  res.status(200).json(movie);
});

// DELETE /movies/:id -> 204 (no body) or 404
app.delete("/movies/:id", (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) {
    return sendMovieNotFound(res);
  }

  movies = movies.filter((m) => m.id !== movie.id);
  res.status(204).end();
});

// ---------------------------------------------------------------------------
// These must come after all valid routes
// ---------------------------------------------------------------------------

// Unknown route -> 404 JSON
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "The requested route does not exist",
    },
  });
});

// Error handler (4 parameters) -> must be last
app.use((err, req, res, next) => {
  // Broken JSON in the request body is the client's mistake, not a server error
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Request body is not valid JSON",
      },
    });
  }

  console.error(err);

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred",
    },
  });
});

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
