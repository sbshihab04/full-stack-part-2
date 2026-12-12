# Study Diary – Week 3

**Course:** Backend Development  
**Topic:** Backend Development with Python FastAPI – the same REST API with another technology  
**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week3

---

## 1. Setup

- **Python:** Python 3.14.2 on Windows (`python --version`), used from the VS Code terminal (PowerShell).
- **Project folder:** `week3/fastapi-movies`
- **Virtual environment:** created with `python -m venv .venv` and activated with `.venv\Scripts\Activate.ps1`. After activation `(.venv)` appears at the start of the terminal line. My PowerShell execution policy was already `RemoteSigned` from earlier weeks, so the activation script was allowed to run.
- **Packages:** `python -m pip install fastapi "uvicorn[standard]"`, also saved in `requirements.txt`. The `.venv` folder is in `.gitignore`, so it is not pushed to GitHub. Anyone can recreate it with `pip install -r requirements.txt`.
- **Run:** `uvicorn main:app --reload`. `main` is the file `main.py`, `app` is the FastAPI object inside it, and `--reload` restarts the server when I save the file (like nodemon).
- The API runs at http://127.0.0.1:8000 and Swagger UI at http://127.0.0.1:8000/docs.

![Terminal: (.venv) active, packages installed from requirements.txt and Uvicorn running](fastapi-movies/screenshots/01-setup-terminal.png)

### Use of AI

This week AI tools were allowed. I used an AI assistant to help port my Week 2 Express code (`app.js`) to FastAPI and to explain the new Python syntax. I then ran the API myself, tested every endpoint in Swagger UI (including the error cases), and read through the code so that I understand what each part does. The concept answers and the reflection below are written from my own experience.

---

## 2. Implementation

I kept exactly the same resource as in Week 2: each movie has `id`, `title`, `year` and `genre`. The server creates the `id`. The data is still an in-memory list, so it resets when the server restarts. Full code: `week3/fastapi-movies/main.py`.

### Endpoints

| Method | Path               | What it does                         | Status codes  |
|--------|--------------------|--------------------------------------|---------------|
| GET    | /movies            | All movies, optional filter and sort | 200, 422      |
| GET    | /movies/{movie_id} | One movie                            | 200, 404, 422 |
| POST   | /movies            | Creates a movie, server creates id   | 201, 422      |
| PUT    | /movies/{movie_id} | Replaces a whole movie, keeps id     | 200, 404, 422 |
| PATCH  | /movies/{movie_id} | Updates only the sent fields         | 200, 404, 422 |
| DELETE | /movies/{movie_id} | Removes a movie                      | 204, 404, 422 |

### Pydantic models (they replace my `validateMovie()` function)

In Express I wrote about 45 lines of `if` checks in `validateMovie(body, partial)`. In FastAPI the same rules are described as types:

```python
NonEmptyStr = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Year = Annotated[int, Field(ge=MIN_YEAR, le=MAX_YEAR)]   # 1888 .. this year + 5

class MovieCreate(BaseModel):      # POST and PUT: everything required
    title: NonEmptyStr
    year: Year
    genre: NonEmptyStr

class MovieUpdate(BaseModel):      # PATCH: everything optional
    title: NonEmptyStr | None = None
    year: Year | None = None
    genre: NonEmptyStr | None = None

class Movie(BaseModel):            # what the API returns
    id: int
    title: str
    year: int
    genre: str
```

`MovieUpdate` also has a small validator that rejects `null` for a field that was sent (`{"title": null}`), because "optional" should mean "may be left out", not "may be erased".

### Routes

```python
@app.get("/movies/{movie_id}", response_model=Movie)
def get_movie(movie_id: int):
    return find_movie(movie_id)          # raises HTTPException(404) if missing

@app.post("/movies", response_model=Movie, status_code=201)
def create_movie(movie: MovieCreate):
    new_movie = {"id": next_id(), **movie.model_dump()}
    movies.append(new_movie)
    return new_movie

@app.put("/movies/{movie_id}", response_model=Movie)
def replace_movie(movie_id: int, movie: MovieCreate):
    old = find_movie(movie_id)
    replaced = {"id": old["id"], **movie.model_dump()}   # keep the id
    movies[movies.index(old)] = replaced
    return replaced

@app.patch("/movies/{movie_id}", response_model=Movie)
def update_movie(movie_id: int, changes: MovieUpdate):
    movie = find_movie(movie_id)
    movie.update(changes.model_dump(exclude_unset=True))  # only sent fields
    return movie

@app.delete("/movies/{movie_id}", status_code=204)
def delete_movie(movie_id: int):
    movies.remove(find_movie(movie_id))
    return Response(status_code=204)     # no body
```

The 404 handling is in one helper. `raise` stops the route immediately, like `return sendMovieNotFound(res)` did in Express:

```python
def find_movie(movie_id: int) -> dict:
    for movie in movies:
        if movie["id"] == movie_id:
            return movie
    raise HTTPException(status_code=404, detail="Movie not found")
```

`model_dump(exclude_unset=True)` was the key for PATCH. It returns only the fields that the client really sent. For `{"year": 2011}` it gives `{"year": 2011}`, not `{"title": None, "year": 2011, "genre": None}`, so the title and genre are not overwritten.

### Query parameters (Task 4)

I ported the same three filters as in Week 2. Function parameters that are not in the path automatically become query parameters:

```python
@app.get("/movies", response_model=list[Movie])
def get_movies(
    genre: str | None = None,
    min_year: int | None = None,
    sort: Literal["year", "title"] | None = None,
):
    result = list(movies)
    if genre is not None:
        result = [m for m in result if m["genre"].lower() == genre.strip().lower()]
    if min_year is not None:
        result = [m for m in result if m["year"] >= min_year]
    if sort == "year":
        result.sort(key=lambda m: m["year"])
    elif sort == "title":
        result.sort(key=lambda m: m["title"].lower())
    return result
```

In Express I had to check `minYear` with a regex and `sort` by hand. Here the types `int` and `Literal["year", "title"]` do that check: `?min_year=abc` and `?sort=rating` are rejected with 422 before my function runs. (In Python the usual naming style is `min_year` instead of `minYear`.)

---

## 3. Testing (Task 5)

I tested in Swagger UI at `/docs`, and also ran a full list of 30 requests from top to bottom on a fresh server. All responses are in `week3/fastapi-movies/test-evidence.txt`.

| Test                     | Request                                    | Result |
|--------------------------|--------------------------------------------|--------|
| GET all                  | `GET /movies`                              | 200, 5 movies |
| GET existing             | `GET /movies/1`                            | 200, Inception |
| GET missing              | `GET /movies/999`                          | 404 `{"detail": "Movie not found"}` |
| GET id that is not a number | `GET /movies/abc`                       | 422 (int_parsing) |
| Valid POST               | `{"title":"Arrival","year":2016,"genre":"Sci-Fi"}` | 201, id 6 |
| Invalid POST             | `"year": "not a year"`                     | 422 (int_parsing, loc body → year) |
| Invalid POST             | blank title, genre missing                 | 422 with **two** errors |
| Invalid POST             | `"year": 1500`                             | 422 (greater_than_equal 1888) |
| Invalid POST             | broken JSON                                | 422 (json_invalid) |
| Complete PUT             | `PUT /movies/2` with all three fields      | 200, id 2 kept |
| Incomplete PUT           | `PUT /movies/2` without genre              | 422 (genre missing) |
| PUT / PATCH missing id   | `/movies/999`                              | 404 |
| Partial PATCH            | `PATCH /movies/1` `{"year": 2011}`         | 200, only year changed |
| Invalid PATCH            | `{"year": "abc"}` / `{"title": null}`      | 422 |
| DELETE                   | `DELETE /movies/3`                         | 204, empty body |
| GET after DELETE         | `GET /movies/3`, `DELETE /movies/3` again  | 404, 404 |
| Query: genre             | `?genre=sci-fi`                            | 200, only Sci-Fi |
| Query: min_year          | `?min_year=2010`                           | 200, filtered |
| Query: invalid           | `?min_year=abc`, `?sort=rating`            | 422 |
| Query: combined          | `?genre=sci-fi&min_year=2000&sort=title`   | 200, filtered and sorted |

### Screenshots from my laptop (Swagger UI)

All endpoints were listed in Swagger UI automatically, together with the Pydantic schemas:

![Swagger UI overview](fastapi-movies/screenshots/02-swagger-overview.png)

Missing resource. Swagger marks the 404 as "Undocumented" because I raise it with `HTTPException` inside the function, so FastAPI cannot see it from the type hints. Only 200 and 422 are documented automatically:

![GET /movies/999 404 Not Found](fastapi-movies/screenshots/03-get-999-404.png)

Valid POST:

![POST /movies 201 Created](fastapi-movies/screenshots/04-post-valid-201.png)

Invalid POST (`"year": "not a year"`):

![Invalid POST 422 Unprocessable Content](fastapi-movies/screenshots/05-post-invalid-422.png)

Partial PATCH (only the year was sent):

![PATCH /movies/1 200 OK](fastapi-movies/screenshots/06-patch-200.png)

DELETE:

![DELETE /movies/3 204 No Content](fastapi-movies/screenshots/07-delete-204.png)

Query parameter, valid and invalid value:

![GET /movies?min_year=2010 200 OK](fastapi-movies/screenshots/08-query-min-year-200.png)

![GET /movies?min_year=abc 422](fastapi-movies/screenshots/09-query-invalid-422.png)

### What I observed

- **Invalid data never reaches my function.** FastAPI and Pydantic reject it first and answer with **422 Unprocessable Content**, not 400 like my Express API. The error is a list under `detail`, and each item says where the problem is (`"loc": ["body", "year"]`), what is wrong (`"msg"`), and what was sent (`"input"`). If there are several problems, all of them are listed at once.
- **The same thing happens for path and query parameters.** `/movies/abc` and `?min_year=abc` are rejected because of the `int` type hint. In Express I had to convert `req.params.id` with `Number()` myself.
- **Pydantic is a little more relaxed than my Express validation.** `"year": "2013"` (a number inside a string) was accepted and saved as the integer 2013, because Pydantic converts it by default ("lax mode"). My Express code rejected that. `"not a year"` is still rejected, because it cannot be converted.
- **The error format is different from Week 2.** In Express I designed my own `{ "error": { "code", "message", "details" } }` shape. FastAPI uses its own standard shape. It is less customised, but I got it without writing any code.
- **Broken JSON is a different error.** When I first forgot the quotes around `not a year`, the body was not valid JSON at all and FastAPI answered 422 with `json_invalid` ("JSON decode error"). With quotes it was valid JSON with a wrong type, and the error became `int_parsing` for `year`.
- **Unknown routes** return `404 {"detail": "Not Found"}` automatically. In Express I needed my own catch-all middleware for this.

---

## 4. FastAPI concepts (Task 6)

**What is FastAPI? What role does it have in the application?**  
FastAPI is a Python web framework for building APIs. It plays the same role as Express did: it maps an HTTP method and path to my function, reads the path, query and body data, validates it, and turns the return value into a JSON response with the right status code. It also generates the API documentation.

**What is Uvicorn? How is its role different from FastAPI?**  
Uvicorn is the web server (an ASGI server). It listens on port 8000, receives the raw HTTP requests and passes them to the FastAPI app, then sends the answer back. FastAPI decides *what* the answer is, Uvicorn handles the *network* part. In Node.js both jobs were in one place, because `app.listen()` started Node's built-in HTTP server.

**What is a Python virtual environment (.venv) and why do we use one?**  
A `.venv` is a private folder with its own Python and its own installed packages for one project. It keeps the project's FastAPI version separate from other projects and from the system Python, so projects do not break each other. It is similar to `node_modules`, except that it has to be activated. It is not pushed to Git; `requirements.txt` is used to recreate it.

**What is Pydantic used for in a FastAPI application?**  
Pydantic describes the shape of the data with classes and type hints, for example `MovieCreate` with `title: str` and `year: int`. FastAPI uses these models to parse and validate the request body, convert values to the right types, and return 422 with clear errors for bad data. The same models also appear as schemas in Swagger UI.

**What does the decorator `@app.get("/movies")` do?**  
It registers the function below it as the handler for `GET /movies`. When a GET request comes to that path, FastAPI calls the function and returns its result as JSON. It is the FastAPI version of `app.get("/movies", (req, res) => {...})` in Express.

**What is the purpose of type hints such as `movie_id: int` in FastAPI?**  
In normal Python, type hints are only information. FastAPI really uses them: it converts the path value `"1"` to the integer `1`, and returns 422 if the value is not a number (like `abc`). The type hints also tell FastAPI where a value comes from (path, query or body) and are shown in the documentation.

**What is Swagger UI? Why did I not have to describe every endpoint manually?**  
Swagger UI is an interactive web page at `/docs` that lists all endpoints and lets me send requests with "Try it out" and see the responses. FastAPI builds an OpenAPI description automatically from my decorators, type hints, Pydantic models and status codes, and Swagger UI displays it. Because the documentation comes from the code itself, it is always up to date.

---

## 5. REST concepts vs framework-specific concepts

The central question of the week: what stayed the same, and what changed?

| Same in both (REST / HTTP)              | Express way                        | FastAPI way                          |
|-----------------------------------------|------------------------------------|--------------------------------------|
| Resource `/movies`, CRUD with GET / POST / PUT / PATCH / DELETE | `app.get(path, handler)` | `@app.get(path)` decorator |
| Path parameter `/movies/1`              | `req.params.id` (string, convert with `Number`) | `movie_id: int` (converted automatically) |
| Query parameters `?min_year=2000`       | `req.query.minYear` (string, check by hand) | function parameter `min_year: int \| None = None` |
| JSON request body                       | `express.json()` + `req.body`      | Pydantic model parameter              |
| Validation, 4xx for bad input           | my own `validateMovie()`, 400      | Pydantic, 422 automatically           |
| 404 for missing resource                | `res.status(404).json(...)`        | `raise HTTPException(404)`            |
| 201 Created, 204 No Content             | `res.status(201)`, `res.status(204).end()` | `status_code=201`, `Response(status_code=204)` |
| Responses in JSON                       | `res.json(obj)`                    | `return obj`                          |
| Server                                  | `app.listen(3000)` in Node         | separate server: Uvicorn              |
| Logging                                 | Morgan middleware                  | Uvicorn prints each request           |
| Documentation                           | none (I wrote `requests.http`)     | Swagger UI generated automatically    |

HTTP methods, status codes, resources, path and query parameters, JSON and the idea of validating input belong to REST and HTTP. Route syntax, how the request data is accessed, how validation is written, and the error format belong to the framework.

---

## 6. Reflection: Express vs FastAPI (Task 7)

**Which implementation did I find easier to read?**  
FastAPI. When I open `main.py`, each route is only a few lines and the function signature already says everything: the path, that `movie_id` is an `int`, which model the body must match and what comes back. My Express `app.js` is about 300 lines and the FastAPI file about 170. The difference is almost all the validation code that I no longer need.

**Which implementation did I find easier to write?**  
Express, at least for now. I have used JavaScript and Express for two weeks, so `req`, `res` and `res.status(404).json(...)` feel natural to me. In FastAPI some things were new and I had to stop and look them up, for example decorators, `Annotated`, `Literal` and `model_dump(exclude_unset=True)`. Once I understood them, adding a route was actually faster than in Express.

**What did I like about FastAPI?**  
That so much comes for free. Writing `year: int` was enough to reject `"not a year"` with a clear message, and `movie_id: int` made `/movies/abc` fail without any code from me. Setup was also smooth this time: Python 3.14.2 was already installed, and `.venv\Scripts\Activate.ps1` worked straight away because I had already fixed the PowerShell execution policy in Week 1, when it blocked `npm`.

**What did I prefer in Express?**  
Control. In Week 2 I designed my own error format with `code`, `message` and `details`, and I could decide to use 400 for bad input. FastAPI always answers 422 with its own `detail` list, and changing that needs extra work. Express is also very explicit, so I can see exactly what happens to each request, and plugging in middleware like Morgan was easy.

**Did automatic validation with Pydantic make development easier? Why or why not?**  
Yes, clearly. In Week 2, `validateMovie()` with the `partial` flag for PATCH was one of the longest and most error-prone parts. In FastAPI I wrote two small models, `MovieCreate` and `MovieUpdate`, and that was it. The errors are also better, because they list every problem at once and say exactly where it is (`"loc": ["body", "year"]`). One surprise was that Pydantic accepted `"2013"` as a year by converting it, which my Express code would have rejected, so automatic does not mean the same rules.

**What did I think about the automatic Swagger UI?**  
It was the part I liked most. In Weeks 1 and 2 I had to write every test in `requests.http` or set it up in Postman. This week I just opened `/docs`, clicked "Try it out" and tested all routes, including the error cases. It also caught a mistake of mine: the first time I typed `not a year` into the POST body without quotes and got a 422 "JSON decode error" instead of the validation error I expected. After adding the quotes I got the real `int_parsing` error. That showed me the difference between broken JSON and valid JSON with wrong data.

**If I had to start a small new REST API today, which would I choose?**  
FastAPI. For a small API, built-in validation, type conversion and documentation save a lot of code and testing time, and the code is easier to read later. I would still pick Express if the project were already JavaScript, for example next to a React frontend, so that the whole project uses one language.
