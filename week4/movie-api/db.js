const { Pool } = require("pg");

// The connection settings come from .env (loaded in app.js before this file).
// The password is never written in the code.
const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

// An idle client in the pool can lose its connection (for example when
// PostgreSQL is restarted). Log it instead of crashing the whole server.
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

module.exports = pool;
