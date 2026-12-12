// models/userModel.js – ALL User SQL lives here (same layer as movieModel.js).
// Parameterized queries ($1, $2, ...) only. The Model never hashes passwords
// and never decides status codes: it only reads and writes rows.
import pool from "../config/db.js";

// Columns that are safe to send to a client: NO password_hash here.
const PUBLIC_COLUMNS = `
  id,
  email,
  role,
  created_at AS "createdAt"
`;

// For login: the only query that returns password_hash, so the Controller
// can compare it with bcrypt. Returns the user row or null.
export async function findByEmail(email) {
  const result = await pool.query(
    `SELECT id, email, role, password_hash
     FROM users
     WHERE email = $1`,
    [email]
  );
  return result.rows[0] ?? null;
}

// For GET /auth/me. Returns the public user data or null.
export async function findById(id) {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS}
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

// Stores a new user. role is not sent, so PostgreSQL uses DEFAULT 'user'.
// RETURNING only the public columns -> the hash never leaves the database layer.
export async function create(email, passwordHash) {
  const result = await pool.query(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING ${PUBLIC_COLUMNS}`,
    [email, passwordHash]
  );
  return result.rows[0];
}
