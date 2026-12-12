// validation/authValidation.js – Joi schemas for /auth/register and /auth/login.
// Same approach as validation/movieValidation.js (optional Week 6 extension).
import Joi from "joi";

// Emails are trimmed and stored in lower case, so "Joe@Example.com" and
// "joe@example.com" are the same user (UNIQUE works as expected).
const email = Joi.string().trim().lowercase().email().max(255);

export const registerSchema = Joi.object({
  email: email.required(),
  // bcrypt only uses the first 72 bytes of a password, so longer ones are rejected
  password: Joi.string().min(8).max(72).required(),
}).unknown(false); // e.g. { "role": "admin" } is NOT allowed at registration

export const loginSchema = Joi.object({
  email: email.required(),
  password: Joi.string().max(72).required(),
}).unknown(false);
