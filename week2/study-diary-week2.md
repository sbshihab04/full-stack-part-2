# Study Diary – Week 2

**Course:** Backend Development  
**Topic:** Building a better REST API: complete CRUD, validation, query parameters, middleware and API testing  
**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week2

---

## 1. Implementation

I continued the Movie API from Week 1 (copied to `week2/movie-api`). The data is still an in-memory array, but each movie now has `id`, `title`, `year` and `genre` (instead of `director`). The server creates the `id`; the client sends `title`, `year` and `genre`.

### Endpoints

| Method | Path        | What it does                         | Status codes  |
|--------|-------------|--------------------------------------|---------------|
| GET    | /movies     | All movies, optional filter and sort | 200, 400      |
| GET    | /movies/:id | One movie                            | 200, 404      |
| POST   | /movies     | Creates a movie, server creates id   | 201, 400      |
| PUT    | /movies/:id | Replaces a whole movie               | 200, 400, 404 |
| PATCH  | /movies/:id | Updates only the sent properties     | 200, 400, 404 |
| DELETE | /movies/:id | Removes a movie                      | 204, 404      |

Any other route returns **404 ROUTE_NOT_FOUND**. Full code: `week2/movie-api/app.js` in the repository.

### PUT and PATCH: how my implementations differ

**PUT** validates with `partial = false`, so title, year and genre are all required. It builds a completely new object and keeps only the old `id`:

```js
app.put("/movies/:id", (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) return sendMovieNotFound(res);

  const body = getBody(req);
  const errors = validateMovie(body); // partial = false
  if (errors.length > 0) return sendValidationError(res, errors);

  const replaced = {
    id: movie.id,
    title: body.title.trim(),
    year: body.year,
    genre: body.genre.trim(),
  };
  movies = movies.map((m) => (m.id === movie.id ? replaced : m));
  res.status(200).json(replaced);
});
```

**PATCH** validates with `partial = true`, so missing properties are allowed, but the ones that are sent must be valid. It only changes a property if it is not `undefined` (not a truthy check, because a valid value can be falsy):

```js
app.patch("/movies/:id", (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) return sendMovieNotFound(res);

  const body = getBody(req);
  const errors = validateMovie(body, true); // partial = true
  if (errors.length > 0) return sendValidationError(res, errors);

  if (body.title !== undefined) movie.title = body.title.trim();
  if (body.year !== undefined) movie.year = body.year;
  if (body.genre !== undefined) movie.genre = body.genre.trim();

  res.status(200).json(movie);
});
```

**DELETE** returns `res.status(204).end()`, so the response has no body.

### Answers: PUT vs PATCH (Task 1.5)

- **Replacing vs partially updating:** PUT sends the whole new version of the movie and replaces the old one. PATCH sends only the properties that should change; the rest stay as they were.
- **Why PUT needs all properties:** PUT means "this is the complete movie now". If a property were missing, the server would not know its new value, and the movie would end up incomplete.
- **Why PATCH is convenient:** to change only the year I send `{ "year": 2011 }`. I do not need to know or resend the title and genre.
- **genre missing from PUT:** 400 Bad Request with `"genre is required"`, and the movie is not changed.
- **genre missing from PATCH:** no error. The genre keeps its old value and only the sent properties change (200 OK).

### Validation rules

| Property | Rule                                              |
|----------|---------------------------------------------------|
| title    | a non-empty string                                |
| year     | an integer between 1888 and current year + 5      |
| genre    | a non-empty string                                |

I used the `validateMovie(body, partial = false)` function from the task. It returns a list of errors. POST and PUT use `partial = false`, PATCH uses `partial = true`. If the list is not empty, the route returns 400:

```js
function sendValidationError(res, details) {
  return res.status(400).json({
    error: { code: "VALIDATION_ERROR", message: "Movie data is invalid", details },
  });
}
```

Missing movies use the same shape: `{ "error": { "code": "MOVIE_NOT_FOUND", "message": "Movie not found" } }`. In Express 5 `req.body` is `undefined` when no JSON is sent, so a small `getBody(req)` helper turns that into `{}` before validating.

### Query parameters

`GET /movies` supports three optional query parameters. Without them, all movies are returned.

| Parameter | Example          | Meaning                                        |
|-----------|------------------|------------------------------------------------|
| genre     | `?genre=sci-fi`  | Only this genre, case-insensitive              |
| minYear   | `?minYear=2000`  | Movies from this year onwards                  |
| sort      | `?sort=year`, `?sort=title` | Oldest first / alphabetical         |

Both filters can be used together. No match gives **200 with `[]`**. An invalid `minYear` or an unsupported `sort` gives **400 INVALID_QUERY_PARAMETER**. I work on a copy (`[...movies]`), so sorting never changes the original array order:

```js
let result = [...movies];
if (genre !== undefined) {
  const wanted = genre.trim().toLowerCase();
  result = result.filter((m) => m.genre.toLowerCase() === wanted);
}
if (minYear !== undefined) {
  result = result.filter((m) => m.year >= Number(minYear));
}
if (sort === "year") result.sort((a, b) => a.year - b.year);
else if (sort === "title") result.sort((a, b) => a.title.localeCompare(b.title));
res.status(200).json(result);
```

### Joi (short concept)

- **How the Joi schema matches my manual rules:** `Joi.string().trim().min(1).required()` is the same as my "title / genre must be a non-empty string" and "is required" checks, and `Joi.number().integer().min(1888).required()` is my year check (mine also has a maximum year).
- **Why a schema helps with many resources:** the rules are written once, in one place, in a short readable form. Every route can reuse the same schema instead of repeating long `if` blocks, so the rules stay consistent and are easier to change.

---

## 2. Middleware

My middleware order in `app.js`:

```js
app.use(morgan("dev"));        // 1. logging (or simpleLogger)
app.use(express.json());       // 2. read JSON bodies
// 3. the six /movies routes
app.use(unknownRouteHandler);  // 4. 404 ROUTE_NOT_FOUND
app.use(errorHandler);         // 5. 500 (and 400 for broken JSON), always last
```

**What does `express.json()` do?** It reads the request body, and if the `Content-Type` is `application/json` it parses the JSON text into a JavaScript object in `req.body`. Without it, `req.body` is `undefined` (Express 5), so POST, PUT and PATCH could not read the movie data and would fail validation.

**What does `next()` do?** It passes the request to the next middleware or route in the chain.

**Simple logger questions (Task 4.2)**
- *When is it executed?* For every request, before the routes, because it is registered with `app.use()` above them.
- *What does `next()` do?* It lets Express continue to the next middleware and finally to the route that sends the response.
- *What if `next()` is removed and no response is sent?* The request hangs. The client waits until it times out, because nobody sends a response. (With `next()` commented out, the logger still prints `GET /movies`, but the client never gets a response.)

**My simple logger vs Morgan**

| Simple logger | Morgan (`dev`) |
|---|---|
| `GET /movies/1` | `GET /movies/1 200 0.544 ms - 57` |
| Logs when the request **arrives** | Logs when the response is **finished** |
| Only method and URL | Also status code (coloured), response time and size |
| Written by me, 3 lines | Installed package, many ready formats |

I kept `simpleLogger` in the code but it is turned off. Morgan is the default, so a request is not logged twice. `node app.js --simple-logger` uses my logger instead.

**Why middleware order matters:** Express runs middleware from top to bottom.
- `express.json()` must come before the routes, or `req.body` is empty in the routes.
- The unknown-route handler must come after all routes, otherwise it would answer every request with 404.
- The error handler (4 parameters) must be last so it can catch errors from everything above it.
- The logger should come **before** `express.json()`. With broken JSON, `express.json()` jumps straight to the error handler, so a logger placed after it never logs that request. With Morgan first, it is logged as `POST /movies 400`.

---

## 3. Testing

There are 26 test requests in `requests.http` (REST Client). They cover success, invalid input and missing resources. I restart the server before a full run, so the data always starts from the same 5 movies and the tests can be repeated. A full run with all responses is saved in `movie-api/test-evidence.txt`.

### Results

| # | Test | Expected | Actual |
|---|------|----------|--------|
| 1 | Get all movies | 200, array | 200 ✅ |
| 2 | Get one existing movie | 200, Inception | 200 ✅ |
| 3 | Get a missing movie (999) | 404 MOVIE_NOT_FOUND | 404 ✅ |
| 4 | Create a valid movie | 201, new id 6 | 201 ✅ |
| 6 | Create an invalid movie | 400 with details | 400 ✅ |
| 7 | Year 1800 | 400 | 400 ✅ |
| 8 | Replace with PUT | 200, all fields replaced | 200 ✅ |
| 9 | PUT with missing properties | 400 | 400 ✅ |
| 10 | PUT missing movie | 404 | 404 ✅ |
| 11 | PATCH only year | 200, only year changes | 200 ✅ |
| 12 | PATCH with empty genre | 400 | 400 ✅ |
| 13 | PATCH missing movie | 404 | 404 ✅ |
| 14 | `?genre=sci-fi` (lower case) | 200, only Sci-Fi | 200 ✅ |
| 16 | `?genre=Sci-Fi&minYear=2000&sort=year` | 200, filtered + sorted | 200 ✅ |
| 17 | `?sort=title` | 200, A→Z | 200 ✅ |
| 18 | `?genre=Western` | 200, `[]` | 200 ✅ |
| 19 | `?minYear=invalid` | 400 | 400 ✅ |
| 20 | `?sort=rating` | 400 | 400 ✅ |
| 21 | GET /movies after sorting | original order | ids 1–6 ✅ |
| 22 | Delete a movie | 204, empty body | 204 ✅ |
| 23 | Delete the same movie again | 404 | 404 ✅ |
| 25 | Unknown route | 404 ROUTE_NOT_FOUND | 404 ✅ |
| 26 | Broken JSON body | 400 INVALID_JSON | 400 ✅ |

### Screenshots from my laptop (REST Client in VS Code)

I ran the requests from `requests.http` on my own laptop.

**GET /movies → 200**, an array with the 5 starting movies:

![GET /movies 200 OK](movie-api/screenshots/01-get-all-200.png)

**GET /movies/1 → 200**, the correct movie:

![GET /movies/1 200 OK](movie-api/screenshots/02-get-movie-1-200.png)

**POST /movies → 201**, the server created id 6 (fresh server with `node app.js`):

![POST /movies 201 Created](movie-api/screenshots/03-post-201.png)

**PATCH /movies/1 with `{"year": 2011}` → 200**. Only the year changed; title and genre stayed the same:

![PATCH /movies/1 200 OK](movie-api/screenshots/04-patch-200.png)

### Successful requests (full test run)

```text
POST /movies   {"title":"Arrival","year":2016,"genre":"Sci-Fi"}
HTTP/1.1 201 Created
{"id":6,"title":"Arrival","year":2016,"genre":"Sci-Fi"}
```

**PUT (replace)**

```text
PUT /movies/1   {"title":"Inception: Updated Edition","year":2010,"genre":"Sci-Fi"}
HTTP/1.1 200 OK
{"id":1,"title":"Inception: Updated Edition","year":2010,"genre":"Sci-Fi"}
```

**PATCH (partial update)** – only the year changed; title and genre stayed the same:

```text
PATCH /movies/1   {"year":2011}
HTTP/1.1 200 OK
{"id":1,"title":"Inception: Updated Edition","year":2011,"genre":"Sci-Fi"}
```

**DELETE** – 204 and no body:

```text
DELETE /movies/1
HTTP/1.1 204 No Content
(empty body)
```

**Filtered collection**

```text
GET /movies?genre=Sci-Fi&minYear=2000&sort=year
HTTP/1.1 200 OK
[{"id":1,"title":"Inception: Updated Edition","year":2011,"genre":"Sci-Fi"},
 {"id":5,"title":"Interstellar","year":2014,"genre":"Sci-Fi"},
 {"id":6,"title":"Arrival","year":2016,"genre":"Sci-Fi"}]
```

### Invalid input and missing resources

**GET /movies/999 → 404** with the consistent JSON error (screenshot from my laptop):

![GET /movies/999 404 Not Found](movie-api/screenshots/06-get-999-404.png)

**Invalid POST → 400** with validation details (screenshot from my laptop):

![Invalid POST 400 Bad Request](movie-api/screenshots/07-post-invalid-400.png)

All error cases from the full test run:

```text
POST /movies   {"title":"","year":"not a number"}
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Movie data is invalid",
  "details":["title must be a non-empty string","year must be a valid integer","genre is required"]}}
```

```text
PUT /movies/1   {"title":"Inception"}
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDATION_ERROR","message":"Movie data is invalid",
  "details":["year is required","genre is required"]}}

GET /movies?minYear=invalid
HTTP/1.1 400 Bad Request
{"error":{"code":"INVALID_QUERY_PARAMETER","message":"Query parameters are invalid",
  "details":["minYear must be an integer"]}}

GET /movies/999
HTTP/1.1 404 Not Found
{"error":{"code":"MOVIE_NOT_FOUND","message":"Movie not found"}}

DELETE /movies/1   (second time)
HTTP/1.1 404 Not Found
{"error":{"code":"MOVIE_NOT_FOUND","message":"Movie not found"}}

GET /does-not-exist
HTTP/1.1 404 Not Found
{"error":{"code":"ROUTE_NOT_FOUND","message":"The requested route does not exist"}}
```

### Logging in the terminal

**Simple logger** (`node app.js --simple-logger` on my laptop). It printed one line per request: method and URL, nothing else. POST appears twice because I sent it twice:

```text
Movie API running on http://localhost:3000
GET /movies
GET /movies/1
POST /movies
POST /movies
PATCH /movies/1
```

![Simple logger output in the VS Code terminal](movie-api/screenshots/05-simple-logger-terminal.png)

**Morgan on my laptop.** I stopped the simple logger with Ctrl + C, started `node app.js` (Morgan) and sent four requests. The same terminal shows both loggers, so the difference is easy to see: Morgan also prints the status code (coloured), the response time and the response size.

```text
GET /movies 200 2.073 ms - 299
GET /movies/999 404 17.949 ms - 64
POST /movies 201 21.963 ms - 55
POST /movies 400 0.564 ms - 169
```

![Simple logger and then Morgan in the VS Code terminal](movie-api/screenshots/08-morgan-terminal.png)

**Morgan** (`node app.js`, full run of all 26 requests in `requests.http`, also saved in `test-evidence.txt`). Every line shows method, URL, status code, response time and response size:

```text
Movie API running on http://localhost:3000
GET /movies 200 2.260 ms - 299
GET /movies/1 200 0.544 ms - 57
GET /movies/999 404 0.318 ms - 64
POST /movies 201 5.309 ms - 55
GET /movies/6 200 0.248 ms - 55
POST /movies 400 0.493 ms - 169
POST /movies 400 0.468 ms - 114
PUT /movies/1 200 0.368 ms - 74
PUT /movies/1 400 0.562 ms - 122
PUT /movies/999 404 0.302 ms - 64
PATCH /movies/1 200 0.322 ms - 74
PATCH /movies/1 400 0.417 ms - 118
PATCH /movies/999 404 0.507 ms - 64
GET /movies?genre=sci-fi 200 0.251 ms - 252
GET /movies?minYear=2010 200 0.191 ms - 252
GET /movies?genre=Sci-Fi&minYear=2000&sort=year 200 0.235 ms - 193
GET /movies?sort=title 200 7.446 ms - 372
GET /movies?genre=Western 200 0.146 ms - 2
GET /movies?minYear=invalid 400 0.245 ms - 126
GET /movies?sort=rating 400 0.234 ms - 130
GET /movies 200 0.163 ms - 372
DELETE /movies/1 204 0.189 ms - -
DELETE /movies/1 404 0.173 ms - 64
GET /movies/1 404 0.165 ms - 64
GET /does-not-exist 404 0.190 ms - 83
POST /movies 400 1.227 ms - 76
```

---

## 4. Reflection

**What is the most important difference between PUT and PATCH?**
PUT replaces the whole movie, so every property must be sent. PATCH changes only the properties that are sent and keeps the rest.

**Why should backend input always be validated?**
The client cannot be trusted. Anyone can send any JSON, for example an empty title or `"year": "not a number"`. Without validation, broken data would be saved and could crash other code later. A 400 with clear details also tells the client exactly what to fix.

**What is the purpose of middleware?**
Middleware is code that runs for requests between arriving and the route, for example parsing JSON, logging, or handling unknown routes and errors. It is written once and reused for every route instead of being repeated.

**Why should unsuccessful requests also be tested?**
Real clients make mistakes, and errors are where most bugs hide. Testing 400 and 404 cases shows that bad data is really rejected, that the right status code and a clear JSON error come back, and that the server does not crash.

**What was the most challenging part of the exercise?**
Getting the middleware order right and making PUT and PATCH behave differently while using the same validation function. The broken-JSON request was a good example: it only appears in the log when Morgan is registered above `express.json()`.

**What was the most important thing I learned?**
A good API is predictable: every endpoint uses the right status code, and every error has the same JSON shape. That makes the API much easier to use and to test.
