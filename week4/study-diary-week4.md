# Study Diary – Week 4

**Course:** Backend Development  
**Topic:** Databases and Data Persistence – replacing the in-memory Movie array with PostgreSQL  
**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week4

---

## Written answers to questions

### Database concepts (Task 1)

**What is data persistence?** Persistence means that data is still there after the program that created it stops, for example after a restart, a crash or a new deployment. The data is written to storage that lives outside the process, like a database on disk. In Weeks 1–3 my movies were not persistent: every restart brought back the same starting list.

**Why is a JavaScript array not suitable as the main storage of a backend?** The array lives in the memory of one Node process, so everything is lost when the process stops. It also cannot be shared if the API runs on two servers, it cannot hold more data than the RAM, and it has no rules (constraints), no safe concurrent updates and no backups. It is fine only for learning and quick prototypes.

**What is the difference between a database and a DBMS? Which one is PostgreSQL?** A database is the organised collection of data itself, for example my backend_course database with the movies table. A DBMS (database management system) is the software that stores that data and lets programs create, read, update and delete it with a query language, while handling users, constraints, transactions and concurrency. PostgreSQL is a DBMS (a relational one); backend_course is a database inside it.

**When is a JSON file reasonable, and what are its limits in a multi-user backend?** A JSON file is fine for small, mostly read-only data such as configuration, seed data or a single-user tool or prototype. Limitations: (1) two requests writing at the same time can overwrite each other’s changes or corrupt the file, because there is no locking or transactions; (2) the whole file must be read and rewritten for every change, which gets slow as it grows; (3) there are no constraints or types, so bad data is easy to save; (4) searching means loading everything, there are no indexes.

**Relational vs document database?** A relational database stores data in tables with a fixed schema of columns and connects tables with keys; it is queried with SQL. Example: PostgreSQL (also MySQL). A document database stores flexible JSON-like documents in collections, and documents in the same collection can have different fields. Example: MongoDB.

**Table, row, column, schema, primary key:** A table is a set of data about one kind of thing, like movies. A row is one record, for example one movie. A column is one attribute that every row has, with a data type, for example title VARCHAR(200). A schema is the structure: which tables and columns exist, their types and constraints (in PostgreSQL also a namespace, the default one is public). A primary key is the column that uniquely identifies each row; in my table it is id.

**What is a foreign key and what problem does it solve?** A foreign key is a column that refers to the primary key of another table, for example reviews.movie_id → movies.id. The database then refuses a review for a movie that does not exist and does not let me delete a movie that still has reviews (unless I choose ON DELETE CASCADE). It solves the problem of broken references (“orphan” rows) and keeps related data consistent.

**What is a constraint? NOT NULL and PRIMARY KEY:** A constraint is a rule that the database itself enforces on every insert and update, no matter which program sends the data. NOT NULL means the column must always have a value; in my table a movie without a director is rejected. PRIMARY KEY means the value is unique and not null, so every row can be found by it.

**What is a transaction? Example:** A transaction groups several SQL statements so that they either all succeed (COMMIT) or none of them happen (ROLLBACK). Example: a bank transfer subtracts 100 € from account A and adds 100 € to account B; if the second step fails, the first must be undone, otherwise money disappears. Another example: creating an order and reducing the product stock.

**What is an index, and why not index every column?** An index is an extra data structure (usually a B-tree) that lets the database find rows by a column without reading the whole table, like the index at the back of a book. The primary key gets one automatically. Indexing every column is not a good idea, because each index takes disk space and must be updated on every INSERT, UPDATE and DELETE, which slows writes; indexes only help on columns that are actually searched, filtered or sorted often.

**What is SQL injection, and how do parameterized queries prevent it?** SQL injection happens when user input is glued into the SQL text, so that a value like 1; DROP TABLE movies becomes part of the command and the database runs it. In a parameterized query the SQL text only contains placeholders ($1, $2) and the values are sent separately, so PostgreSQL always treats them as data, never as SQL. I tested this: a POST with the title Robert'); DROP TABLE movies; -- was simply saved as a title and the table was fine.

### Theory questions after the implementation

**Role of the pg package:** pg (node-postgres) is the PostgreSQL client for Node.js. It opens connections to the PostgreSQL server, sends SQL with the parameter values, and gives the answer back as JavaScript objects (result.rows). Without it Express would have no way to talk to the database.

**What is a connection pool, and why is it useful in an HTTP server?** A pool keeps a few database connections open and lends one to each query, then takes it back. Opening a new connection for every HTTP request would be slow (network handshake and login each time), and many parallel requests could open too many connections. With a pool, requests reuse connections and the number of connections stays limited (10 by default in pg).

**Why are the route handlers async?** Because a database query takes time and pool.query() returns a Promise. Declaring the handler async lets me use await, so the code waits for the result without blocking Node: while one request waits for PostgreSQL, the server can handle other requests.

**What does await pool.query(...) do?** It borrows a connection from the pool, sends the SQL text and the parameter array to PostgreSQL, waits until the answer comes back, returns the connection to the pool and gives me the result object. If the query fails, await throws the error, so my catch block can pass it to next(error).

**result.rows vs result.rows[0]:** result.rows is always an array of all returned rows, even if there are 0 or 1, so GET /movies sends result.rows. result.rows[0] is the first row object (or undefined if there was none), which I use when I expect exactly one movie: GET /movies/:id, POST, PUT and PATCH. That is why I check result.rows.length === 0 first to return 404.

**Why release_year AS year?** In the database the column is called release_year, which is a clear name in SQL. My API has always used the JSON field year, so AS year renames the column in the result. The clients get exactly the same JSON as before and do not need to know the column name.

**Why credentials in .env and not in app.js?** app.js goes to GitHub, so a password written there would be public and stay in the Git history forever. .env stays only on my computer (it is in .gitignore), each environment (my laptop, a server, Neon) can have its own values without changing code, and the committed .env.example shows which variables are needed with a fake password.

**How do WHERE id = $1 and [id] belong together?** $1 is a numbered placeholder in the SQL text, and [id] is the array of values passed as the second argument of pool.query(). The first element of the array goes to $1, the second to $2 and so on. pg sends them separately, so the id can only ever be a value, not SQL code.

**What stayed the same in the REST API?** The URLs, the HTTP methods, the JSON shape of a movie (id, title, director, year), the status codes (200, 201, 204, 400, 404), the validation with validateMovie() and the error format { error: { code, message, details } }. Only the inside of the route handlers changed: array methods became SQL. (One small change: the course table uses director instead of my Week 2 genre, so I followed the course spec.)

**What proved that the data was persistent?** I created Arrival with POST /movies (ids 4 and 5, because I sent the request twice), saw the rows in pgAdmin, stopped Express with Ctrl + C and started it again. GET /movies?director=villeneuve still returned both Arrival rows with 200. In Weeks 1–3 a movie created with POST was always gone after a restart.

## Exercises, relevant code, explanations and screenshots

**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week4

AI-assisted coding was allowed this week. I used an AI assistant to help turn my array code into parameterized SQL and to explain PostgreSQL errors. I never gave it my real database password. I ran everything on my own laptop, tested every request and checked the rows in pgAdmin myself.

### Task 2: Local PostgreSQL environment

I installed PostgreSQL 19 Server, pgAdmin 4 and the command-line tools with the EDB installer for Windows. Settings: user postgres, server localhost. The installer suggested port 5433 instead of the normal 5432, because port 5432 was already in use on my laptop, so my server runs on 5433. The installer asks for the password of the postgres database user; pgAdmin can also ask for a master password, which only protects the passwords saved inside pgAdmin. Neither password is in this diary or in any screenshot. In pgAdmin I could expand Servers → PostgreSQL → Databases, Login/Group Roles and Tablespaces, then I created the database backend_course and opened the Query Tool for it.

### Task 3: Table and SQL operations

database.sql recreates the table and the seed data, so I can always go back to the same starting point:

```sql
DROP TABLE IF EXISTS movies;

CREATE TABLE movies (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    director VARCHAR(200) NOT NULL,
    release_year INTEGER NOT NULL
);

INSERT INTO movies (title, director, release_year)
VALUES
    ('Inception', 'Christopher Nolan', 2010),
    ('The Matrix', 'The Wachowskis', 1999),
    ('Parasite', 'Bong Joon-ho', 2019);

SELECT * FROM movies ORDER BY id;
```

| Column | Type | Constraint | Meaning |
|---|---|---|---|
| id | INTEGER | GENERATED ALWAYS AS IDENTITY, PRIMARY KEY | PostgreSQL creates 1, 2, 3 … |
| title | VARCHAR(200) | NOT NULL | Movie title |
| director | VARCHAR(200) | NOT NULL | Director |
| release_year | INTEGER | NOT NULL | Shown as year in the API |

GENERATED ALWAYS AS IDENTITY replaces my Week 2 code Math.max(...ids) + 1: the database creates the id, so two requests at the same time can never get the same id.

![pgAdmin Query Tool on backend_course: database.sql created the movies table with the 3 seed rows.](movie-api/screenshots/01-pgadmin-table-rows.png)
*Screenshot 1. pgAdmin Query Tool on backend_course: database.sql created the movies table with the 3 seed rows.*

Then I tested the SQL CRUD statements one by one (week4/movie-api/sql-crud-tests.sql). RETURNING * shows the row that was changed:

```sql
SELECT * FROM movies WHERE id = 1;                      -- one movie

INSERT INTO movies (title, director, release_year)
VALUES ('Arrival', 'Denis Villeneuve', 2016)
RETURNING *;                                            -- id 4 created

UPDATE movies SET release_year = 2017 WHERE id = 4 RETURNING *;
DELETE FROM movies WHERE id = 4 RETURNING *;

INSERT INTO movies (title, release_year) VALUES ('No Director', 2020);
-- ERROR: null value in column "director" ... violates not-null constraint
```

![A successful SQL write: INSERT … RETURNING * shows the new row with id 4 created by PostgreSQL.](movie-api/screenshots/02-sql-insert-returning.png)
*Screenshot 2. A successful SQL write: INSERT … RETURNING * shows the new row with id 4 created by PostgreSQL.*

### Task 4: Connecting Express to PostgreSQL

I copied my Week 2 project to week4/movie-api and ran npm install pg dotenv. The real settings are in .env, which is in .gitignore. The repository only has .env.example with a placeholder password. In my own .env I changed PGPORT to 5433:

```env
PORT=3001
PGHOST=localhost
PGPORT=5432          # my laptop: 5433
PGDATABASE=backend_course
PGUSER=postgres
PGPASSWORD=your_actual_password
```

db.js creates one Pool for the whole app and exports it:

```js
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

module.exports = pool;
```

In app.js, require("dotenv").config() is the very first line, because db.js reads process.env when the Pool is created. Before touching CRUD I added the health endpoint:

```js
app.get("/health/database", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");
    res.json({ status: "ok", databaseTime: result.rows[0].database_time });
  } catch (error) {
    next(error);
  }
});
```

![GET /health/database returns 200 with the time from PostgreSQL, so Express can run SQL.](movie-api/screenshots/03-health-200.png)
*Screenshot 3. GET /health/database returns 200 with the time from PostgreSQL, so Express can run SQL.*

### Task 5: Replacing the array with SQL

The movies array is removed. Every route is async, uses pool.query() with $ placeholders and sends errors to next(error). A shared column list keeps the JSON the same as before:

```js
const MOVIE_COLUMNS = `id, title, director, release_year AS year`;

// GET /movies/:id
const id = parseId(req.params.id);          // "abc", "0", "1.5" -> null
if (id === null) return sendInvalidId(res); // 400
const result = await pool.query(
  `SELECT ${MOVIE_COLUMNS} FROM movies WHERE id = $1`, [id]);
if (result.rows.length === 0) return sendMovieNotFound(res); // 404
res.json(result.rows[0]);

// POST /movies  (validateMovie() runs first -> 400)
const result = await pool.query(
  `INSERT INTO movies (title, director, release_year)
   VALUES ($1, $2, $3)
   RETURNING ${MOVIE_COLUMNS}`,
  [body.title.trim(), body.director.trim(), body.year]);
res.status(201).json(result.rows[0]);

// DELETE /movies/:id
const result = await pool.query(
  "DELETE FROM movies WHERE id = $1 RETURNING id", [id]);
if (result.rows.length === 0) return sendMovieNotFound(res);
res.status(204).end();                      // no JSON with 204
```

PUT runs UPDATE … SET title = $1, director = $2, release_year = $3 WHERE id = $4 after the full validation, and returns 404 when no row was updated. PATCH builds the SQL from a server-side allow-list, so a field name from the client never becomes SQL text:

```js
const allowedFields = { title: "title", director: "director", year: "release_year" };

const setClauses = [];
const values = [];
for (const [field, column] of Object.entries(allowedFields)) {
  if (body[field] !== undefined) {
    values.push(body[field]);
    setClauses.push(`${column} = $${values.length}`);
  }
}
if (setClauses.length === 0) return sendValidationError(res, [...]); // {} -> 400
values.push(id);
const result = await pool.query(
  `UPDATE movies SET ${setClauses.join(", ")}
   WHERE id = $${values.length}
   RETURNING ${MOVIE_COLUMNS}`, values);
// {"year": 2011} -> UPDATE movies SET release_year = $1 WHERE id = $2
```

Filtering and sorting work the same way: director (case-insensitive, part of the name with ILIKE), year and minYear become $ parameters, and sortBy=id|year|title is looked up in a second allow-list. ?sortBy=rating gets 400 and is never put into the SQL.

All database errors reach the centralized error middleware after the routes. It logs the real error in the terminal but sends only a short JSON message to the client. When I stopped the PostgreSQL service the API answered 503 DATABASE_UNAVAILABLE, and with a wrong password it answered 500 while the terminal showed “password authentication failed”.

### Task 6: Testing the database-backed API

requests.http has 27 requests. I ran database.sql, started the server and ran them from top to bottom. All results matched (full output: week4/movie-api/test-evidence.txt):

| Test | Request | Result |
|---|---|---|
| Database health | GET /health/database | 200, databaseTime |
| GET all | GET /movies | 200, array of 3 rows |
| GET existing / missing | GET /movies/1, /movies/999 | 200 / 404 |
| Invalid id | GET /movies/abc | 400 INVALID_ID |
| POST valid / invalid | Arrival / empty title, year as text | 201 (sent twice: ids 4, 5) / 400 |
| SQL injection as data | title "Robert'); DROP TABLE movies; --" | 201, saved as text |
| PUT complete / incomplete | PUT /movies/2 / without director | 200 / 400 |
| PATCH one field / empty | {"year": 2011} / {} | 200 / 400 |
| PATCH unknown field | {"rating": 10} | 400 |
| PUT, PATCH missing id | /movies/999 | 404 |
| DELETE twice | DELETE /movies/3 two times | 204 / 404 |
| Filter | ?director=nolan, ?year=2016, ?minYear=2010 | 200, correct rows |
| Sort | ?sortBy=year, ?sortBy=title | 200, correct order |
| Invalid query | ?sortBy=rating, ?year=abc | 400 |
| After restart | GET /movies?director=villeneuve | 200, Arrival |

Screenshots from my laptop (VS Code REST Client):

![POST /movies returns 201 Created; PostgreSQL generated the id. I clicked Send Request twice by accident, so this is the second Arrival, id 5.](movie-api/screenshots/04-post-201.png)
*Screenshot 4. POST /movies returns 201 Created; PostgreSQL generated the id. I clicked Send Request twice by accident, so this is the second Arrival, id 5.*

![PUT without director is rejected with 400 VALIDATION_ERROR before any SQL runs.](movie-api/screenshots/05-put-incomplete-400.png)
*Screenshot 5. PUT without director is rejected with 400 VALIDATION_ERROR before any SQL runs.*

After POST, PUT, PATCH and DELETE I checked the table in pgAdmin. Inception has the year 2011 (PATCH), The Matrix was replaced by The Matrix Reloaded (PUT), Parasite (id 3) is gone (DELETE), and the SQL injection title is saved as normal text (id 6). Arrival is there twice (ids 4 and 5) because I sent the POST twice. That was a useful mistake: it shows that POST is not idempotent, every POST creates a new row with a new id, while sending the same PUT twice would give the same result:

![SELECT * FROM movies in pgAdmin: the changes made through the API are real rows in PostgreSQL.](movie-api/screenshots/06-pgadmin-after-api.png)
*Screenshot 6. SELECT * FROM movies in pgAdmin: the changes made through the API are real rows in PostgreSQL.*

### Persistence proof

1) POST /movies created Arrival (ids 4 and 5). 2) I saw the rows in pgAdmin. 3) I stopped Express with Ctrl + C. 4) I started it again with node app.js. 5) GET /movies?director=villeneuve still returned both Arrival rows with 200 OK.

![Express stopped and restarted in the terminal; GET /movies?director=villeneuve still returns both Arrival rows from PostgreSQL.](movie-api/screenshots/07-persistence-restart.png)
*Screenshot 7. Express stopped and restarted in the terminal; GET /movies?director=villeneuve still returns both Arrival rows from PostgreSQL.*

### What I learned

- **The API contract did not change.** Same URLs, methods, JSON and status codes. I only replaced find, push, map and filter with SELECT, INSERT, UPDATE and DELETE. A client would not notice anything, except that the data now survives a restart.
- **The database checks rules too.** My validateMovie() still gives friendly 400 messages, but NOT NULL and VARCHAR(200) are a second safety net that works even for SQL typed by hand in pgAdmin.
- **Values and names are different.** Values go safely through $1, $2. Column names (ORDER BY, the SET list in PATCH) cannot be parameters, so they must come from my own allow-list.
- **RETURNING saves a query.** INSERT, UPDATE and DELETE … RETURNING give me the changed row at once, and an empty result means “not found”, so I do not need a SELECT first.
- **Restarting is now safe.** Before, every restart reset my data. Now the order of my tests matters, so I run database.sql when I want a clean start.

The optional Neon extension was not done this week.

---

## Sources

- Course material: Backend Development, Week 4 exercise.
- PostgreSQL documentation: https://www.postgresql.org/docs/current/
- node-postgres documentation: https://node-postgres.com/
- pgAdmin 4 documentation: https://www.pgadmin.org/docs/
- dotenv package: https://www.npmjs.com/package/dotenv
- Claude (AI assistant) – used to explain concepts, help write and debug the code, and help structure the diary. I ran all the code myself, took the screenshots, tested every endpoint and reviewed the results.
