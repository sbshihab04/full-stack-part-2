// controllers/authController.js – register, login and "who am I".
// The Controller hashes and compares passwords with bcrypt and creates the
// JWT. SQL stays in models/userModel.js. When these functions run, Joi
// (validateBody) has already checked and normalized req.body.
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as User from "../models/userModel.js";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config/auth.js";

const SALT_ROUNDS = 10; // cost factor: 2^10 bcrypt rounds

function sendError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

// A real bcrypt hash of a random password. Used when the email is unknown,
// so a login for an unknown user takes as long as a wrong password and
// both answer with the same 401 (an attacker cannot tell which emails exist).
const DUMMY_HASH = await bcrypt.hash("no-such-user-password", SALT_ROUNDS);

// POST /auth/register -> 201 (user without password) or 409 (email taken)
export async function register(req, res) {
  const { email, password } = req.body;

  const existing = await User.findByEmail(email);
  if (existing) {
    return sendError(res, 409, "EMAIL_ALREADY_EXISTS", "A user with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await User.create(email, passwordHash);
    res.status(201).json(user);
  } catch (error) {
    // Two registrations at the same moment: the UNIQUE constraint wins
    if (error.code === "23505") {
      return sendError(res, 409, "EMAIL_ALREADY_EXISTS", "A user with this email already exists");
    }
    throw error; // anything else -> errorHandler (500)
  }
}

// POST /auth/login -> 200 { token } or 401 (same answer for every failure)
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findByEmail(email);
  const passwordMatches = await bcrypt.compare(
    password,
    user ? user.password_hash : DUMMY_HASH
  );

  if (!user || !passwordMatches) {
    return sendError(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  }

  // Payload: only what the backend needs to know who is calling and what
  // they may do. NO password, NO hash, NO secret (a JWT is signed, not encrypted).
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN, algorithm: "HS256" }
  );

  res.json({ token });
}

// GET /auth/me (authenticate first) -> 200 current user, fresh from the database
export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) return sendError(res, 404, "USER_NOT_FOUND", "User not found");
  res.json(user);
}
