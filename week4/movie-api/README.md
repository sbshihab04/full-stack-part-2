# Movie API (Week 4, Express + PostgreSQL)

The Week 2 Express Movie API with the in-memory array replaced by a local
PostgreSQL database (node-postgres `Pool`, parameterized SQL). Data now survives
restarts of the Express process.

Fields follow the Week 4 course table: `title`, `director`, `release_year`
(returned to clients as `year`).

## Setup

1. Create the database `backend_course` in pgAdmin and run `database.sql` in its Query Tool.
2. Copy `.env.example` to `.env` and put your own PostgreSQL password in `.env`
   (`.env` is in `.gitignore`, never commit it). If PostgreSQL runs on another
   port (for example 5433), change `PGPORT` in `.env`.
3. Install and run:

```powershell
npm install
node app.js
```

API: http://localhost:3001 · Health check: http://localhost:3001/health/database

## Files

| File | What it is |
|------|------------|
| `database.sql` | Drops, creates and seeds the `movies` table (3 movies) |
| `sql-crud-tests.sql` | SQL CRUD statements with `RETURNING *` (Task 3.2) |
| `db.js` | Exports the PostgreSQL `Pool`, settings from environment variables |
| `.env.example` | Safe placeholder values for `.env` |
| `app.js` | Express app: health endpoint, CRUD routes with SQL, error middleware |
| `requests.http` | 27 REST Client tests (success, failure, filter/sort, persistence) |
| `test-evidence.txt` | Output of a full test run against PostgreSQL 16 |

## Endpoints

| Method | Path | Success | Errors |
|--------|------|---------|--------|
| GET | /health/database | 200 | 500/503 |
| GET | /movies | 200 | 400 (bad query) |
| GET | /movies/:id | 200 | 400, 404 |
| POST | /movies | 201 | 400 |
| PUT | /movies/:id | 200 | 400, 404 |
| PATCH | /movies/:id | 200 | 400 (incl. empty body), 404 |
| DELETE | /movies/:id | 204 (no body) | 400, 404 |

## Query parameters for GET /movies

| Parameter | Example | Meaning |
|-----------|---------|---------|
| `director` | `?director=nolan` | Case-insensitive, part of the name |
| `year` | `?year=2016` | Exact release year |
| `minYear` | `?minYear=2010` | Release year 2010 or later |
| `sortBy` | `?sortBy=year` | `id` (default), `year` or `title` (server-side allow-list) |
