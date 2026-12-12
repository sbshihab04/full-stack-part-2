// validation/movieValidation.js – Joi schemas: a description of what a
// valid Movie request body looks like. The schemas only DESCRIBE the rules;
// middleware/validateMovie.js is what runs them for a request.
import Joi from "joi";

const MAX_YEAR = new Date().getFullYear() + 5;

// Rules for one field, shared by both schemas
const title = Joi.string().trim().min(1).max(255);
const director = Joi.string().trim().min(1).max(255);
const year = Joi.number().integer().strict().min(1888).max(MAX_YEAR);
// .strict() -> the string "2016" is NOT turned into the number 2016,
// so a wrong data type is reported instead of silently accepted.

// POST and PUT: a complete movie, every field required
export const movieCreateSchema = Joi.object({
  title: title.required(),
  director: director.required(),
  year: year.required(),
}).unknown(false); // e.g. { "rating": 10 } -> "rating" is not allowed

// PATCH: same rules, every field optional, but at least one is needed
export const movieUpdateSchema = Joi.object({
  title,
  director,
  year,
})
  .min(1) // {} -> "value must have at least 1 key"
  .unknown(false);
