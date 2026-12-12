# Study Diary – Week 5

**Course:** Backend Development  
**Topic:** Modularize and Validate Your Backend – Router → Middleware → Controller → Model → PostgreSQL, with Joi  
**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week5

---

## Written answers to questions

### Modular backend structure

**Why do we modularize a backend application?** When everything is in one app.js, one file has to be read for every change, and a small change to SQL can break routing or error handling. With modules, every file has one job, so it is easier to find code, test one part, reuse it (validateMovieId is used by four routes) and add new things without touching the rest. My Week 4 app.js had about 330 lines; now app.js has about 30 lines and only sets up the application.

**What is the responsibility of a Router?** The Router is the map of the API for one resource. In routes/movies.js each line says which method and path exist and which middleware and Controller run, in which order. It does not contain logic itself. app.js registers it once with app.use("/movies", movieRouter), so inside the Router "/" means /movies.

**What is the responsibility of a Controller?** The Controller is the HTTP layer. It reads what it needs from the request (req.query, req.body, res.locals.movieId), calls the Model, and decides the response: status code (200, 201, 204, 404), JSON body and headers such as Location after POST. It knows nothing about SQL.

**What is the responsibility of a Model in this project?** movieModel.js is the only place with Movie SQL. It has findAll, findById, create, replace, update and remove. It knows table and column names (release_year AS year), uses parameterized queries ($1, $2) and returns normal JavaScript data: an array, an object, null when nothing was found, or true/false for remove.

**What is middleware?** Middleware is a function (req, res, next) that runs between receiving the request and the Controller. It can check or change the request, stop it with a response (for example 400), or call next() to pass it on. In my project express.json(), morgan, validateMovieId, validateMovie, notFoundHandler and errorHandler are middleware.

**Why should SQL not be located in a Controller?** Then the Controller would have two jobs, HTTP and database, and would be hard to read and test. If the table or the database changes (for example a column is renamed, or we move to another database), only the Model should change. The same query can also be reused by different Controllers if it lives in the Model.

**Why should the Model not use req or res?** The Model should work without Express. If it used req and res it could only be called from an HTTP request, not from a script, a test or a future job. Status codes are an HTTP decision: the Model just returns null when a movie does not exist, and the Controller turns that into 404.

**What is a validation schema?** A schema is a description of what valid data looks like: which fields exist, their types, which are required and their limits. With Joi I write it as an object, for example title: Joi.string().trim().min(1).max(255).required(). It replaces my long hand-written if statements from Weeks 2–4.

**What is the difference between the Joi schema and the validateMovie middleware?** The schema (validation/movieValidation.js) only describes the rules, it does nothing alone. The middleware (middleware/validateMovie.js) runs a schema for a real request: it calls schema.validate(req.body), sends 400 with all errors if it fails, or puts the cleaned value back into req.body and calls next(). One middleware works with any schema I give it.

**Why do POST/PUT and PATCH use different Joi schemas?** POST creates and PUT replaces a whole movie, so title, director and year are all required. PATCH changes only some fields, so every field is optional, but the same rules apply to the fields that are sent, and an empty object {} is rejected with .min(1) because it would change nothing.

**What is the purpose of next() in middleware?** next() tells Express that this middleware is finished and the next function in the chain should run. If validateMovieId calls next(), validateMovie or the Controller runs. If a middleware sends a response instead, it does not call next() and the chain stops. next(error) jumps to the error handler.

**How does the final structure make authentication easier to add next week?** Authentication is just another middleware. I can write middleware/authenticate.js once and add it in the Router, for example router.post("/", authenticate, validateMovie(movieCreateSchema), addMovie), or for all routes with router.use(authenticate). The Controllers and the Model do not have to change.

## Exercises, relevant code, explanations and screenshots

**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week5

AI-assisted coding was allowed this week. I used an AI assistant to help move my Week 4 code into modules, update the import paths and write the Joi schemas. I refactored one responsibility at a time, ran the tests after every step, and I can explain every file below.

### Exercise 1: Starting point and Git checkpoints

I copied my working Week 4 project to week5/movie-api and tested database health, GET all, GET one, POST, PUT, PATCH and DELETE. All gave the expected status codes, so I made the first checkpoint. I made one commit after each stage, so I could always go back to a working version:

```text
9dd393f Working backend before modularization
564a824 Modularize Movie API
6b31074 Add Joi validation
```

### Exercises 2–5: New project structure

The package.json now has "type": "module", and every file uses import and export (no require or module.exports). db.js moved to config/db.js and loads .env with import "dotenv/config".

| File | Responsibility |
|---|---|
| app.js | Setup only: morgan, express.json(), health check, app.use("/movies", movieRouter), fallback handlers, listen |
| config/db.js | PostgreSQL Pool from .env, checkDatabase() for /health/database |
| routes/movies.js | API map: method + path → middleware → Controller |
| controllers/movieController.js | HTTP: reads the request, calls the Model, status codes, JSON, Location header, 404 |
| models/movieModel.js | All Movie SQL, parameterized, returns plain data |
| middleware/validateMovieId.js | id must be a positive integer → res.locals.movieId, else 400 |
| middleware/validateMovie.js | Runs a Joi schema on req.body, 400 with all errors |
| middleware/notFoundHandler.js | Unknown route → 404 JSON |
| middleware/errorHandler.js | Bad JSON 400, database down 503, other errors 500 |
| validation/movieValidation.js | Joi schemas for POST/PUT and PATCH |

![The modular project structure in VS Code: routes/movies.js is open and the server runs with npm start.](movie-api/screenshots/01-project-structure.png)
*Screenshot 1. The modular project structure in VS Code: routes/movies.js is open and the server runs with npm start.*

app.js is now short. It does not know about Movie SQL or Movie validation:

```js
app.use(morgan("dev"));
app.use(express.json());

app.get("/health/database", async (req, res) => {
  const databaseTime = await checkDatabase();
  res.json({ status: "ok", databaseTime });
});

app.use("/movies", movieRouter);   // registered once

app.use(notFoundHandler);   // after all valid routes
app.use(errorHandler);      // must be last
```

The Router is a clear map of the request pipeline:

```js
router.get("/", getMovies);
router.get("/:id", validateMovieId, getMovieById);
router.post("/", validateMovie(movieCreateSchema), addMovie);
router.put("/:id", validateMovieId,
  validateMovie(movieCreateSchema), replaceMovie);
router.patch("/:id", validateMovieId,
  validateMovie(movieUpdateSchema), updateMovie);
router.delete("/:id", validateMovieId, deleteMovie);
```

A Controller function only does HTTP. It calls the Model and chooses the response:

```js
export async function addMovie(req, res) {
  const movie = await Movie.create(req.body);
  res.location(`/movies/${movie.id}`).status(201).json(movie);
}

export async function updateMovie(req, res) {
  const movie = await Movie.update(res.locals.movieId, req.body);
  if (!movie) return sendMovieNotFound(res);   // null from the Model -> 404
  res.json(movie);
}
```

The Model knows SQL but not Express. It returns null instead of a status code:

```js
export async function findById(id) {
  const result = await pool.query(
    `SELECT id, title, director, release_year AS year
     FROM movies
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}
```

The controllers have no try/catch any more. Express 5 sends a rejected promise from an async handler to errorHandler automatically, so a database error still becomes a clean JSON 500 or 503. I checked this by stopping PostgreSQL: GET /movies returned 503 DATABASE_UNAVAILABLE.

validateMovieId stops a bad id before the Controller and the database:

```js
export default function validateMovieId(req, res, next) {
  const idText = req.params.id;
  const id = Number(idText);
  if (!/^\d+$/.test(idText) || id < 1 || id > 2147483647) {
    return res.status(400).json({
      error: { code: "INVALID_ID",
               message: "Movie id must be a positive integer" },
    });
  }
  res.locals.movieId = id;
  next();
}
```

After the Modularize Movie API commit I ran my whole Week 4 test set again (29 requests, including filters, sorting, broken JSON and an unknown route). All results were the same as before the refactor.

### Exercises 6–8: Joi validation

First I wrote the rules down in words, then as Joi schemas:

| Field | POST and PUT | PATCH |
|---|---|---|
| title | required string, trimmed, 1–255 characters | optional, same rules |
| director | required string, trimmed, 1–255 characters | optional, same rules |
| year | required integer, 1888 – current year + 5 | optional, same rules |
| unknown fields | rejected | rejected |
| empty body {} | rejected (fields required) | rejected (.min(1)) |

```js
const MAX_YEAR = new Date().getFullYear() + 5;
const title = Joi.string().trim().min(1).max(255);
const director = Joi.string().trim().min(1).max(255);
const year = Joi.number().integer().strict().min(1888).max(MAX_YEAR);

export const movieCreateSchema = Joi.object({
  title: title.required(),
  director: director.required(),
  year: year.required(),
}).unknown(false);

export const movieUpdateSchema = Joi.object({ title, director, year })
  .min(1)
  .unknown(false);
```

I added .strict() to year. Without it Joi converts the string "2021" to the number 2021, and then the wrong data type test would pass. My old Week 4 validation also rejected a year sent as text, so this keeps the API the same.

validateMovie receives a schema and returns the middleware that runs it:

```js
export default function validateMovie(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body ?? {}, {
      abortEarly: false,                   // collect ALL errors
      errors: { wrap: { label: false } },
    });
    if (error) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Movie data is invalid",
          details: error.details.map((d) => ({
            field: d.path.join(".") || "body",
            message: d.message,
          })),
        },
      });
    }
    req.body = value;   // trimmed, validated data
    next();
  };
}
```

req.body ?? {} is needed because in Express 5 req.body is undefined when no JSON body is sent. After Joi worked I deleted my old validateMovieBody(), getBody() and trimming code from the Controller (about 60 lines). Because Joi puts the trimmed value back into req.body, "  Arrival  " is saved as "Arrival".

One problem: the spec allows 255 characters, but my Week 4 table used VARCHAR(200). A 230-character title would pass Joi and then fail in PostgreSQL with a 500 error. I changed database.sql to VARCHAR(255), so the database rule and the API rule are the same. I tested a 255-character title (201) and a 256-character title (400).

### Exercise 9: Testing the final request pipeline

I ran database.sql, started the server with npm start and ran all 22 requests in requests.http from top to bottom. All results matched (full output: week5/movie-api/test-evidence.txt):

| Test | Request | Expected | Result |
|---|---|---|---|
| GET all Movies | GET /movies | 200 | 200 |
| GET existing / missing | GET /movies/1, /movies/999 | 200 / 404 | 200 / 404 |
| Invalid Movie ID | GET /movies/abc | 400 | 400 INVALID_ID |
| Valid POST | Arrival, 2016 | 201 | 201, Location: /movies/4 |
| Missing required field | POST without director | 400 | 400 director is required |
| Wrong data type | year: "2021" | 400 | 400 year must be a number |
| Unknown property | rating: 10 | 400 | 400 rating is not allowed |
| Complete PUT | PUT /movies/2, all fields | 200 | 200 |
| Incomplete PUT | PUT without director | 400 | 400 |
| Valid PATCH, one field | {"year": 2011} | 200 | 200 |
| Empty PATCH | {} | 400 | 400 at least 1 key |
| DELETE / repeat DELETE | DELETE /movies/3 twice | 204 / 404 | 204 / 404 |

Screenshots from my laptop (VS Code REST Client):

![Valid POST: 201 Created with Location: /movies/4; the spaces around "  Arrival  " were trimmed by Joi.](movie-api/screenshots/02-post-201.png)
*Screenshot 2. Valid POST: 201 Created with Location: /movies/4; the spaces around "  Arrival  " were trimmed by Joi.*

![POST with several problems: Joi collects every error (abortEarly: false) and the Controller never runs.](movie-api/screenshots/03-post-invalid-400.png)
*Screenshot 3. POST with several problems: Joi collects every error (abortEarly: false) and the Controller never runs.*

![Empty PATCH is rejected by movieUpdateSchema (.min(1)) with 400.](movie-api/screenshots/04-patch-empty-400.png)
*Screenshot 4. Empty PATCH is rejected by movieUpdateSchema (.min(1)) with 400.*

![Morgan log after running all 22 requests from top to bottom: every status code matches the expected result.](movie-api/screenshots/05-terminal-log.png)
*Screenshot 5. Morgan log after running all 22 requests from top to bottom: every status code matches the expected result.*

### What I learned

- **The public API did not change.** Same URLs, JSON and status codes as Week 4. Only the inside of the application is organised differently, and my old tests proved it.
- **Small steps with tests in between.** Test → extract → test. Moving one responsibility at a time made it easy to find the cause when an import path was wrong.
- **The order in the Router is the request pipeline.** validateMovieId runs before validateMovie, and both run before the Controller, so a bad request never reaches the database.
- **Schema and middleware are different things.** The schema describes the rules, the middleware applies them. One middleware works for both schemas.
- **Rules in two places must agree.** Joi and the database column limit must be the same, otherwise valid input can still cause a 500.

---

## Sources

- Course material: Backend Development, Week 5 exercise.
- Express documentation, Routing – express.Router: https://expressjs.com/en/guide/routing.html
- Express documentation, Writing middleware: https://expressjs.com/en/guide/writing-middleware.html
- Joi API documentation: https://joi.dev/api/
- Node.js documentation, ECMAScript modules: https://nodejs.org/api/esm.html
- Claude (AI assistant) – used to explain concepts, help write and debug the code, and help structure the diary. I ran all the code myself, took the screenshots, tested every endpoint and reviewed the results.
