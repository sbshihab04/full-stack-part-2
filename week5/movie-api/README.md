# Movie API (Week 5, modular Express + PostgreSQL + Joi)

The Week 4 Express + PostgreSQL Movie API, refactored into modules (ES Modules,
`"type": "module"`) with Joi request validation. The public API is the same as
in Week 4: same URLs, status codes and JSON. Only the inside changed.

```
Client
   ↓
Movie Router          routes/movies.js
   ↓
validateMovieId       middleware/validateMovieId.js   (routes with :id)
   ↓
validateMovie(schema) middleware/validateMovie.js     (POST, PUT, PATCH)
   ↓
Movie Controller      controllers/movieController.js
   ↓
Movie Model           models/movieModel.js
   ↓
PostgreSQL            config/db.js (Pool)
```

## Project structure

| File | Responsibility |
|------|----------------|
| `app.js` | App setup only: global middleware, health check, registers the Router once, fallback handlers, `listen` |
| `config/db.js` | Loads `.env`, creates the PostgreSQL `Pool`, `checkDatabase()` for the health check |
| `routes/movies.js` | API map: method + path → middleware → Controller |
| `controllers/movieController.js` | HTTP: reads the request, calls the Model, status codes, JSON, `Location` header, 404 |
| `models/movieModel.js` | All Movie SQL (parameterized), returns plain JavaScript data. No `req`/`res` |
| `middleware/validateMovieId.js` | `:id` must be a positive integer → `res.locals.movieId`, else 400 |
| `middleware/validateMovie.js` | Runs a Joi schema on `req.body`, all errors → 400, normalized value → `req.body` |
| `middleware/notFoundHandler.js` | Unknown route → 404 JSON |
| `middleware/errorHandler.js` | Central error handler: bad JSON 400, database down 503, other 500 |
| `validation/movieValidation.js` | Joi schemas: `movieCreateSchema` (POST/PUT), `movieUpdateSchema` (PATCH) |
| `database.sql` | Drops, creates and seeds the `movies` table (title/director `VARCHAR(255)`) |
| `requests.http` | 22 REST Client tests (regression + Joi negative tests) |
| `test-evidence.txt` | Output of the full test run against PostgreSQL |

## Validation rules (Joi)

| Field | POST / PUT | PATCH |
|-------|-----------|-------|
| `title` | required string, trimmed, 1–255 characters | optional, same rules |
| `director` | required string, trimmed, 1–255 characters | optional, same rules |
| `year` | required integer, 1888 – current year + 5 | optional, same rules |
| unknown fields | rejected | rejected, and `{}` is rejected (at least 1 field) |

## Setup

1. In pgAdmin, open the `backend_course` database and run `database.sql` in the Query Tool.
2. Copy `.env` from Week 4 (or copy `.env.example` to `.env` and put your own password there).
   `.env` is in `.gitignore`, never commit it.
3. Install and run:

```powershell
npm install
npm start
```

API: http://localhost:3001 · Health check: http://localhost:3001/health/database

## Git checkpoints

1. `Working backend before modularization` – Week 4 code copied and tested
2. `Modularize Movie API` – Router, Controller, Model, middleware, ES Modules
3. `Add Joi validation` – Joi schemas + `validateMovie` middleware, old body checks removed
