// routes/movies.js – the API map for /movies.
// Each line says: method + path -> middleware (in order) -> Controller.
// app.js mounts this Router at "/movies", so "/" here means "/movies".
import express from "express";
import validateMovieId from "../middleware/validateMovieId.js";
import validateMovie from "../middleware/validateMovie.js";
import {
  movieCreateSchema,
  movieUpdateSchema,
} from "../validation/movieValidation.js";
import {
  getMovies,
  getMovieById,
  addMovie,
  replaceMovie,
  updateMovie,
  deleteMovie,
} from "../controllers/movieController.js";

const router = express.Router();

router.get("/", getMovies);

router.get("/:id", validateMovieId, getMovieById);

router.post("/", validateMovie(movieCreateSchema), addMovie);

router.put(
  "/:id",
  validateMovieId,
  validateMovie(movieCreateSchema),
  replaceMovie
);

router.patch(
  "/:id",
  validateMovieId,
  validateMovie(movieUpdateSchema),
  updateMovie
);

router.delete("/:id", validateMovieId, deleteMovie);

export default router;
