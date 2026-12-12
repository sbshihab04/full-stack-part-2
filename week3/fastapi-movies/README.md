# Movie API (Week 3, FastAPI)

The Week 2 Express Movie API ported to Python, FastAPI and Uvicorn. Same resource (`id`, `title`, `year`, `genre`), same routes, same query parameters. Data is kept in memory, so it resets when the server restarts.

## Run (Windows PowerShell)

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

- API: http://127.0.0.1:8000/movies
- Swagger UI: http://127.0.0.1:8000/docs

## Endpoints

| Method | Path               | Success        | Errors        |
|--------|--------------------|----------------|---------------|
| GET    | /movies            | 200 OK         | 422 (bad query) |
| GET    | /movies/{movie_id} | 200 OK         | 404, 422      |
| POST   | /movies            | 201 Created    | 422           |
| PUT    | /movies/{movie_id} | 200 OK         | 404, 422      |
| PATCH  | /movies/{movie_id} | 200 OK         | 404, 422      |
| DELETE | /movies/{movie_id} | 204 No Content | 404, 422      |

## Query parameters for GET /movies

| Parameter | Example            | Meaning                         |
|-----------|--------------------|---------------------------------|
| genre     | `?genre=sci-fi`    | Only this genre (case-insensitive) |
| min_year  | `?min_year=2000`   | Movies from this year onwards   |
| sort      | `?sort=year` / `?sort=title` | Oldest first / alphabetical |

## Validation (Pydantic)

| Field | Rule                                        |
|-------|---------------------------------------------|
| title | string, trimmed, not empty                  |
| year  | integer between 1888 and current year + 5   |
| genre | string, trimmed, not empty                  |

`MovieCreate` (POST, PUT) requires all three fields. `MovieUpdate` (PATCH) makes them optional but does not allow `null`.
Invalid data returns **422 Unprocessable Content** with FastAPI's `{"detail": [...]}` error list.

## Tests

`test-evidence.txt` has 30 requests and responses from one full run (happy paths, 404s, invalid bodies, invalid query values), plus the Uvicorn log.
