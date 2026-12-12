const express = require("express");

const app = express();
const PORT = 3000;

// Lets Express read JSON request bodies (req.body)
app.use(express.json());

// In-memory "database": lives only while the server process runs
let movies = [
  { id: 1, title: "Inception", director: "Christopher Nolan", year: 2010 },
  { id: 2, title: "The Matrix", director: "The Wachowskis", year: 1999 },
  { id: 3, title: "Parasite", director: "Bong Joon-ho", year: 2019 },
];

// GET /movies -> 200 OK + all movies
app.get("/movies", (req, res) => {
  res.status(200).json(movies);
});

// GET /movies/:id -> 200 OK + one movie, or 404 Not Found
app.get("/movies/:id", (req, res) => {
  const id = Number(req.params.id); // route params are strings, so convert
  const movie = movies.find((m) => m.id === id);

  if (!movie) {
    return res.status(404).json({ error: "Movie not found" });
  }
  res.status(200).json(movie);
});

// POST /movies -> 201 Created + new movie, or 400 Bad Request
app.post("/movies", (req, res) => {
  const { title, director, year } = req.body || {};

  if (!title || !director || year === undefined) {
    return res
      .status(400)
      .json({ error: "title, director and year are required" });
  }

  // New id = biggest existing id + 1 (safe even after deletes)
  const newId = movies.length > 0 ? Math.max(...movies.map((m) => m.id)) + 1 : 1;
  const newMovie = { id: newId, title, director, year };

  movies.push(newMovie);
  res.status(201).json(newMovie);
});

// BONUS: PATCH /movies/:id -> 200 OK + updated movie, or 404
app.patch("/movies/:id", (req, res) => {
  const id = Number(req.params.id);
  const movie = movies.find((m) => m.id === id);

  if (!movie) {
    return res.status(404).json({ error: "Movie not found" });
  }

  const { title, director, year } = req.body || {};
  if (title !== undefined) movie.title = title;
  if (director !== undefined) movie.director = director;
  if (year !== undefined) movie.year = year;

  res.status(200).json(movie);
});

// BONUS: DELETE /movies/:id -> 204 No Content, or 404
app.delete("/movies/:id", (req, res) => {
  const id = Number(req.params.id);
  const exists = movies.some((m) => m.id === id);

  if (!exists) {
    return res.status(404).json({ error: "Movie not found" });
  }

  movies = movies.filter((m) => m.id !== id);
  res.status(204).end();
});

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
