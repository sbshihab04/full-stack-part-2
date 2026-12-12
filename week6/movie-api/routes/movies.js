// routes/movies.js – the API map for /movies.
// Each line says: method + path -> middleware (in order) -> Controller.
// app.js mounts this Router at "/movies", so "/" here means "/movies".
//
// Week 6 access rules:
//   GET            public (no token)
//   POST/PUT/PATCH logged-in user  -> authenticate
//   DELETE         admin only      -> authenticate + authorize("admin")
// Order: authenticate -> authorize -> validation -> Controller
import express from "express";
import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";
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

// Public
router.get("/", getMovies);

router.get("/:id", validateMovieId, getMovieById);

// Logged-in user (role user or admin)
router.post("/", authenticate, validateMovie(movieCreateSchema), addMovie);

router.put(
  "/:id",
  authenticate,
  validateMovieId,
  validateMovie(movieCreateSchema),
  replaceMovie
);

router.patch(
  "/:id",
  authenticate,
  validateMovieId,
  validateMovie(movieUpdateSchema),
  updateMovie
);

// Admin only
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  validateMovieId,
  deleteMovie
);

export default router;
