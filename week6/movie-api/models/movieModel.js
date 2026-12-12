// models/movieModel.js – ALL Movie SQL lives here.
// The Model knows PostgreSQL, SQL and column names. It does NOT know
// Express: no req, no res, no status codes. It takes ordinary values and
// returns ordinary JavaScript data (an array, an object, null or true/false).
import pool from "../config/db.js";

// The column is release_year in SQL, but the API calls it "year".
const MOVIE_COLUMNS = `
  id,
  title,
  director,
  release_year AS year
`;

// Allow-lists: only these fixed strings can ever become part of the SQL text.
// Values from the client always go in as $1, $2, ... parameters.
const SORT_COLUMNS = {
  id: "id",
  year: "release_year",
  title: "title",
};

const UPDATABLE_COLUMNS = {
  title: "title",
  director: "director",
  year: "release_year",
};

export const sortOptions = Object.keys(SORT_COLUMNS);

// filters = { director, year, minYear, sortBy } – all optional, already checked
export async function findAll(filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.director !== undefined) {
    params.push(`%${filters.director}%`);
    conditions.push(`director ILIKE $${params.length}`); // case-insensitive, partial
  }
  if (filters.year !== undefined) {
    params.push(filters.year);
    conditions.push(`release_year = $${params.length}`);
  }
  if (filters.minYear !== undefined) {
    params.push(filters.minYear);
    conditions.push(`release_year >= $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy = SORT_COLUMNS[filters.sortBy] ?? "id";

  const result = await pool.query(
    `SELECT ${MOVIE_COLUMNS}
     FROM movies
     ${where}
     ORDER BY ${orderBy}, id`,
    params
  );
  return result.rows;
}

// Returns the movie, or null if there is no movie with this id
export async function findById(id) {
  const result = await pool.query(
    `SELECT ${MOVIE_COLUMNS}
     FROM movies
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

// movie = { title, director, year }. PostgreSQL creates the id.
export async function create(movie) {
  const result = await pool.query(
    `INSERT INTO movies (title, director, release_year)
     VALUES ($1, $2, $3)
     RETURNING ${MOVIE_COLUMNS}`,
    [movie.title, movie.director, movie.year]
  );
  return result.rows[0];
}

// Replaces every field. Returns the new movie, or null if the id does not exist.
export async function replace(id, movie) {
  const result = await pool.query(
    `UPDATE movies
     SET
       title = $1,
       director = $2,
       release_year = $3
     WHERE id = $4
     RETURNING ${MOVIE_COLUMNS}`,
    [movie.title, movie.director, movie.year, id]
  );
  return result.rows[0] ?? null;
}

// Changes only the fields that are in "updates" (at least one).
// Returns the updated movie, or null if the id does not exist.
export async function update(id, updates) {
  const setClauses = [];
  const values = [];

  for (const [field, column] of Object.entries(UPDATABLE_COLUMNS)) {
    if (updates[field] !== undefined) {
      values.push(updates[field]);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  values.push(id); // the id is always the last placeholder

  const result = await pool.query(
    `UPDATE movies
     SET ${setClauses.join(", ")}
     WHERE id = $${values.length}
     RETURNING ${MOVIE_COLUMNS}`,
    values
  );
  return result.rows[0] ?? null;
}

// Returns true if a row was deleted, false if the id did not exist
export async function remove(id) {
  const result = await pool.query(
    `DELETE FROM movies
     WHERE id = $1`,
    [id]
  );
  return result.rowCount > 0;
}
