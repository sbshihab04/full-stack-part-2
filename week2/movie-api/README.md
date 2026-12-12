# Movie API (Week 2)

REST API for a movie collection, built with Node.js and Express. Data is stored in memory, so it resets every time the server restarts.

## Run

```bash
npm install
node app.js                    # Morgan logger (default)
node app.js --simple-logger    # my own simple logger instead of Morgan
```

Server: http://localhost:3000

## Endpoints

| Method | Path        | Success        | Errors                     |
|--------|-------------|----------------|----------------------------|
| GET    | /movies     | 200 OK         | 400 (invalid query)        |
| GET    | /movies/:id | 200 OK         | 404                        |
| POST   | /movies     | 201 Created    | 400                        |
| PUT    | /movies/:id | 200 OK         | 400, 404                   |
| PATCH  | /movies/:id | 200 OK         | 400, 404                   |
| DELETE | /movies/:id | 204 No Content | 404                        |

Any other route returns `404 ROUTE_NOT_FOUND`.

## Query parameters for GET /movies

| Parameter | Example          | Meaning                                    |
|-----------|------------------|--------------------------------------------|
| genre     | `?genre=sci-fi`  | Only this genre (case-insensitive)         |
| minYear   | `?minYear=2000`  | Movies from this year onwards              |
| sort      | `?sort=year` / `?sort=title` | Oldest first / alphabetical    |

## Validation

| Property | Rule                                              |
|----------|---------------------------------------------------|
| title    | non-empty string                                  |
| year     | integer between 1888 and current year + 5         |
| genre    | non-empty string                                  |

Errors use one shape: `{ "error": { "code": "...", "message": "...", "details": [...] } }`.

## Tests

`requests.http` has 26 requests (VS Code REST Client). Restart the server, then run them from top to bottom. `test-evidence.txt` has the responses and the Morgan log from a full run.
