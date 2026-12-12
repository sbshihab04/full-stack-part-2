// middleware/validateMovie.js – Joi validation for Movie bodies.
// Week 6: the general code moved to validateBody.js so that the auth
// routes can use the same validation; Movie errors keep their old message.
import validateBody from "./validateBody.js";

export default function validateMovie(schema) {
  return validateBody(schema, "Movie data is invalid");
}
