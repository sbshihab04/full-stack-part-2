# Study Diary – Week 1

**Course:** Backend Development  
**Topic:** Backend toolchain, first Movie REST API, testing with REST Client and Postman  
**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week1

---

## Exercise 1: Backend Development Toolchain

### Installed versions

Checked in the VS Code integrated terminal:

```text
$ node --version
v24.15.0

$ npm --version
11.12.1

$ git --version
git version 2.53.0.windows.1
```

**Screenshot: my backend development environment in VS Code**

![Project open in VS Code](movie-api/screenshots/02-project-in-vscode.png)

![npm install and node app.js in the VS Code terminal](movie-api/screenshots/01-server-running.png)

![node, npm and git versions in the VS Code terminal](movie-api/screenshots/00-versions.png)

### VS Code features I tried

- **Integrated terminal:** ran `npm init`, `npm install express` and `node app.js` without leaving the editor.
- **Extensions:** installed REST Client, ESLint and Prettier.
- **JavaScript debugging:** set a breakpoint inside the `GET /movies/:id` route and started `app.js` with *Run and Debug*, so I could see `req.params.id` when a request arrived.
- **Source Control:** initialised a Git repository, staged files and committed from the Source Control panel.

### Short answers

**What problem does REST Client solve?**
It lets me write and send HTTP requests from a plain `.http` file inside VS Code, so I can test my API without switching to another program, and the requests are saved in the project for reuse.

**What is the difference between ESLint and Prettier?**
ESLint checks code *quality* and finds likely bugs (for example unused variables or undefined names). Prettier only handles *formatting* (indentation, quotes, line length) so the code looks consistent.

**Which VS Code feature will be most useful for backend development?**
The integrated terminal, because I constantly start and restart the server and run npm commands while editing code, and seeing the server log next to the code is fast.

### REST Client vs Postman

- **REST Client is convenient because** the requests live as text in `requests.http` inside the project, so they are version-controlled with Git and act as simple API documentation.
- **Postman is convenient because** it has a graphical interface, clearly shows status, headers, time and body, and makes it easy to save collections and use environments.
- **My preference:** REST Client for everyday development, because it stays in the editor next to the code and is saved in the repository. Postman is nicer when I want to explore an API or share a collection with others.

---

## Exercise 2: Movie REST API

### Description of my implementation

I created a Node.js project with `npm init -y`, installed Express with `npm install express` and wrote the whole server in `app.js`. The app uses `express.json()` so it can read JSON request bodies. The movies are stored in an in-memory array called `movies`. The server listens on port 3000.

Every request follows the same flow:

**HTTP request → Express matches the method + path to a route → the route handler runs the logic (find / validate / add) → the handler sends a status code and a JSON response.**

Endpoints:

| Method | Path        | What it does                    | Status codes      |
|--------|-------------|---------------------------------|-------------------|
| GET    | /movies     | Returns all movies              | 200               |
| GET    | /movies/:id | Returns one movie               | 200, 404          |
| POST   | /movies     | Adds a new movie                | 201, 400          |
| PATCH  | /movies/:id | (Bonus) Updates given fields    | 200, 404          |
| DELETE | /movies/:id | (Bonus) Removes a movie         | 204, 404          |

### Relevant code snippets

**Setup:**

```js
const express = require("express");
const app = express();
const PORT = 3000;

app.use(express.json());
```

**GET /movies/:id** – the id in the URL is a string, so I convert it to a number before comparing:

```js
app.get("/movies/:id", (req, res) => {
  const id = Number(req.params.id);
  const movie = movies.find((m) => m.id === id);

  if (!movie) {
    return res.status(404).json({ error: "Movie not found" });
  }
  res.status(200).json(movie);
});
```

**POST /movies** with simple validation and ID generation:

```js
app.post("/movies", (req, res) => {
  const { title, director, year } = req.body || {};

  if (!title || !director || year === undefined) {
    return res
      .status(400)
      .json({ error: "title, director and year are required" });
  }

  const newId = movies.length > 0 ? Math.max(...movies.map((m) => m.id)) + 1 : 1;
  const newMovie = { id: newId, title, director, year };

  movies.push(newMovie);
  res.status(201).json(newMovie);
});
```

I used "largest id + 1" instead of `movies.length + 1`, because after a DELETE the length method could create a duplicate id.

**Bonus – PATCH and DELETE:**

```js
app.patch("/movies/:id", (req, res) => {
  const movie = movies.find((m) => m.id === Number(req.params.id));
  if (!movie) return res.status(404).json({ error: "Movie not found" });

  const { title, director, year } = req.body || {};
  if (title !== undefined) movie.title = title;
  if (director !== undefined) movie.director = director;
  if (year !== undefined) movie.year = year;

  res.status(200).json(movie);
});

app.delete("/movies/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!movies.some((m) => m.id === id)) {
    return res.status(404).json({ error: "Movie not found" });
  }
  movies = movies.filter((m) => m.id !== id);
  res.status(204).end();
});
```

PATCH returns **200 OK** with the updated movie. DELETE returns **204 No Content** because there is nothing left to send back.

### What happened to the data after restarting the server?

I added *Blade Runner* with POST and it appeared in `GET /movies` (4 movies). After stopping the server (Ctrl + C) and starting it again, `GET /movies` returned only the original 3 movies. *Blade Runner* was gone.

**Why:** the `movies` array lives in the server process's memory (RAM). When the process stops, that memory is released, and on start-up `app.js` runs again and recreates the array from the starting data. Nothing was ever saved to disk, so to keep data permanently we need a database.

**Before the restart:** `GET /movies` showed my added movies (I had sent the POST three times, so Blade Runner appears with ids 4, 5 and 6, and Inception was gone because I had tested DELETE).

![GET /movies before restart](movie-api/screenshots/12-get-all-before-restart.png)

**Restart:** stopped the server with Ctrl + C and ran `node app.js` again.

![Server restarted](movie-api/screenshots/13-server-restarted.png)

**After the restart:** `GET /movies` returned only the 3 original movies again, and Inception was back.

I checked this in Postman. Inception (id 1) is back, and the movies I added are gone:

![GET /movies after restart in Postman](movie-api/screenshots/14-postman-get-200.png)

```text
=== GET /movies (AFTER RESTART)
HTTP/1.1 200 OK
[{"id":1,"title":"Inception",...},{"id":2,"title":"The Matrix",...},{"id":3,"title":"Parasite",...}]
```

### Problems I encountered and how I solved them

> Edit this list so it matches what actually happened to you. These are common ones.

1. **`GET /movies/1` returned 404 even though the movie existed.** `req.params.id` is the string `"1"`, and `"1" === 1` is false. Fixed with `Number(req.params.id)`.
2. **POST crashed with "Cannot destructure property 'title' of 'req.body' as it is undefined".** In Express 5, `req.body` is `undefined` when the request has no JSON body or no `Content-Type: application/json` header. Fixed by using `req.body || {}` and by always adding the Content-Type header in `requests.http`.
3. **`Error: listen EADDRINUSE: address already in use :::3000`.** An old server was still running in another terminal. Stopped it with Ctrl + C before starting a new one.
4. **`npm install` was blocked in the VS Code PowerShell terminal** ("running scripts is disabled on this system"). Windows blocks PowerShell scripts by default. Fixed by running `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
5. **Code changes did not show up.** Node does not reload automatically, so I had to restart `node app.js` after every change (later I can use `node --watch app.js`).

---

## Exercise 3: Testing and Documenting the API

### My `requests.http`

```http
### Get all movies
GET http://localhost:3000/movies

### Get movie by ID
GET http://localhost:3000/movies/1

### Movie that does not exist
GET http://localhost:3000/movies/999

### Create a new movie
POST http://localhost:3000/movies
Content-Type: application/json

{
  "title": "Blade Runner",
  "director": "Ridley Scott",
  "year": 1982
}

### Check that the new movie appears
GET http://localhost:3000/movies

### Invalid movie (missing title and year)
POST http://localhost:3000/movies
Content-Type: application/json

{
  "director": "Nobody"
}

### BONUS: Update a movie
PATCH http://localhost:3000/movies/1
Content-Type: application/json

{
  "year": 2011
}

### Verify the update
GET http://localhost:3000/movies/1

### BONUS: Delete a movie
DELETE http://localhost:3000/movies/1

### Verify the delete (should be 404)
GET http://localhost:3000/movies/1
```

### Results of the main scenarios

| Request                       | Expected        | Actual          |
|-------------------------------|-----------------|-----------------|
| GET /movies                   | 200 OK          | 200 OK ✅       |
| GET /movies/1                 | 200 OK          | 200 OK ✅       |
| GET /movies/999               | 404 Not Found   | 404 Not Found ✅|
| POST /movies (valid data)     | 201 Created     | 201 Created ✅  |
| POST /movies (missing data)   | 400 Bad Request | 400 Bad Request ✅|
| PATCH /movies/1 (bonus)       | 200 OK          | 200 OK ✅       |
| DELETE /movies/1 (bonus)      | 204 No Content  | 204 No Content ✅|
| GET /movies/1 after DELETE    | 404 Not Found   | 404 Not Found ✅|

### Evidence

**Successful GET (200)**

```text
GET /movies/1
HTTP/1.1 200 OK
{"id":1,"title":"Inception","director":"Christopher Nolan","year":2010}
```

![GET /movies 200 OK](movie-api/screenshots/03-get-all-movies-200.png)

![GET /movies/1 200 OK](movie-api/screenshots/04-get-movie-1-200.png)

**Successful POST (201)**

```text
POST /movies
HTTP/1.1 201 Created
{"id":4,"title":"Blade Runner","director":"Ridley Scott","year":1982}
```

![POST /movies 201 Created](movie-api/screenshots/06-post-movie-201.png)

After the POST, `GET /movies` returned four movies, including Blade Runner with id 4 (the response grew from 209 to 279 bytes).

![GET /movies after POST 200 OK](movie-api/screenshots/07-get-all-after-post-200.png)

**404 response**

```text
GET /movies/999
HTTP/1.1 404 Not Found
{"error":"Movie not found"}
```

![GET /movies/999 404 Not Found](movie-api/screenshots/05-get-movie-999-404.png)

**400 response**

```text
POST /movies  body: {"director":"Nobody"}
HTTP/1.1 400 Bad Request
{"error":"title, director and year are required"}
```

![Invalid POST 400 Bad Request](movie-api/screenshots/08-post-invalid-400.png)

**Bonus: PATCH and DELETE**

```text
PATCH /movies/1  body: {"year":2011}
HTTP/1.1 200 OK
{"id":1,"title":"Inception","director":"Christopher Nolan","year":2011}

DELETE /movies/1
HTTP/1.1 204 No Content

GET /movies/1
HTTP/1.1 404 Not Found
{"error":"Movie not found"}
```

![PATCH /movies/1 200 OK, year is now 2011](movie-api/screenshots/09-patch-movie-200.png)

![DELETE /movies/1 204 No Content](movie-api/screenshots/10-delete-movie-204.png)

![GET /movies/1 after delete 404 Not Found](movie-api/screenshots/11-get-after-delete-404.png)

**Postman**

I tested `GET /movies` and `POST /movies` (Body → raw → JSON) in Postman and got 200 OK and 201 Created. A POST with an empty body returned 400 Bad Request.

![Postman GET /movies 200 OK](movie-api/screenshots/14-postman-get-200.png)
![Postman POST /movies 201 Created](movie-api/screenshots/15-postman-post-201.png)

I also sent a POST with an empty body in Postman, and it returned 400 Bad Request with the validation error:

![Postman POST with empty body 400 Bad Request](movie-api/screenshots/16-postman-post-empty-400.png)

### Which workflow do I prefer: Postman or REST Client? Why?

I prefer **REST Client**. My test requests are saved in `requests.http` next to the code, they go to GitHub with the project and I can rerun all of them with one click without leaving VS Code. Postman is easier to read visually and better for sharing collections, but for a small project REST Client is faster.

---

## Week 1 Reflection

**What happens from request to response?** The client (REST Client or Postman) sends an HTTP request with a method, a URL and optionally a JSON body. Express receives it, `express.json()` turns the JSON body into `req.body`, and Express finds the route whose method and path match. The handler reads `req.params` / `req.body`, runs the logic on the `movies` array and sends back a status code (200, 201, 400 or 404) with a JSON body using `res.status(...).json(...)`.

**Roles of the tools:**
- **Node.js** runs JavaScript outside the browser, so it can run a server.
- **Express** is a framework on top of Node that makes routing and responses simple.
- **npm** installs and manages packages such as Express (`package.json`).
- **VS Code** is the editor where I write code, run the terminal, debug and use Git.
