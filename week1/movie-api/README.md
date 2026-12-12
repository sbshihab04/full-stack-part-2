# Movie API (Week 1)

Small REST API for a movie collection, built with Node.js and Express. Data is stored in memory.

## Run

```bash
npm install
npm start        # or: node app.js
```

Server: http://localhost:3000

## Endpoints

| Method | Path          | Success          | Errors          |
|--------|---------------|------------------|-----------------|
| GET    | /movies       | 200 OK           | –               |
| GET    | /movies/:id   | 200 OK           | 404 Not Found   |
| POST   | /movies       | 201 Created      | 400 Bad Request |
| PATCH  | /movies/:id   | 200 OK           | 404 Not Found   |
| DELETE | /movies/:id   | 204 No Content   | 404 Not Found   |

Test requests are in `requests.http` (VS Code REST Client).
