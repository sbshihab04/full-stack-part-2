// config/auth.js – JWT settings, read from .env (never hard-coded).
// "dotenv/config" loads .env first, so process.env.JWT_SECRET is set.
import "dotenv/config";

export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

// Without a secret no token could be signed or checked safely, so the
// server refuses to start instead of running with a weak default.
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing. Add it to the .env file and restart.");
}
