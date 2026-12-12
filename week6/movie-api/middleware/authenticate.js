// middleware/authenticate.js – "WHO are you?"
// Reads "Authorization: Bearer <token>", verifies the JWT with the secret
// and puts the verified user ({ id, email, role }) in req.user.
// Missing, invalid or expired token -> 401 Unauthorized.
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/auth.js";

function sendUnauthorized(res, code, message) {
  res.set("WWW-Authenticate", "Bearer"); // tells the client which scheme to use
  return res.status(401).json({ error: { code, message } });
}

export default function authenticate(req, res, next) {
  const header = req.get("Authorization") ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return sendUnauthorized(res, "AUTHENTICATION_REQUIRED", "A Bearer token is required");
  }

  try {
    // verify() checks the signature AND the expiry time (exp).
    // algorithms: only accept the algorithm we sign with.
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    req.user = { id: payload.id, email: payload.email, role: payload.role };
    next(); // authenticated -> go on to authorize / validation / Controller
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return sendUnauthorized(res, "TOKEN_EXPIRED", "The token has expired, log in again");
    }
    return sendUnauthorized(res, "INVALID_TOKEN", "The token is invalid");
  }
}
