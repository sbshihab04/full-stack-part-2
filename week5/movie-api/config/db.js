// config/db.js – creates ONE PostgreSQL connection pool for the whole app.
// "dotenv/config" loads .env before the Pool reads process.env.
// The password is only in .env (never in the code, never on GitHub).
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

// An idle client can lose its connection (for example when PostgreSQL is
// restarted). Log it instead of crashing the whole server.
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

// Used by GET /health/database: asks PostgreSQL for its current time.
export async function checkDatabase() {
  const result = await pool.query("SELECT NOW() AS database_time");
  return result.rows[0].database_time;
}

export default pool;
