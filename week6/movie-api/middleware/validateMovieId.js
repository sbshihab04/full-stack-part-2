// middleware/validateMovieId.js – runs before every route that has :id.
// Route params are always strings, e.g. "5" or "abc". A valid id is a
// positive whole number that fits in a PostgreSQL INTEGER column.
const MAX_INTEGER = 2147483647;

export default function validateMovieId(req, res, next) {
  const idText = req.params.id;
  const id = Number(idText);

  if (!/^\d+$/.test(idText) || id < 1 || id > MAX_INTEGER) {
    // Stop here: the Controller and the database are never called
    return res.status(400).json({
      error: {
        code: "INVALID_ID",
        message: "Movie id must be a positive integer",
      },
    });
  }

  res.locals.movieId = id; // the Controller reads the number from here
  next(); // go on to the next middleware or the Controller
}
