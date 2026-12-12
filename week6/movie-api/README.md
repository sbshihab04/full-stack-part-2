# Movie API (Week 6: authentication and authorization)

The Week 5 modular Express + PostgreSQL + Joi Movie API (ES Modules), extended with
users, bcrypt password hashing, JWT login, an `authenticate` middleware and a
role-based `authorize` middleware. Same project, not a separate auth app.

```
Register → bcrypt → PostgreSQL → Login → JWT → authenticate → authorize → validation → Controller
```

## Access rules

| Operation | Access | Middleware chain |
|-----------|--------|------------------|
| `GET /movies`, `GET /movies/:id` | Public | (validateMovieId) → Controller |
| `POST /movies` | Logged-in user | authenticate → validateMovie → Controller |
| `PUT /movies/:id`, `PATCH /movies/:id` | Logged-in user | authenticate → validateMovieId → validateMovie → Controller |
| `DELETE /movies/:id` | Admin only | authenticate → authorize("admin") → validateMovieId → Controller |
| `POST /auth/register` | Public | validateBody(registerSchema) → register |
| `POST /auth/login` | Public | validateBody(loginSchema) → login |
| `GET /auth/me` | Logged-in user | authenticate → me |

| Status | Meaning in this API |
|--------|---------------------|
| 401 Unauthorized | No token, not a Bearer token, wrong signature, or expired (`AUTHENTICATION_REQUIRED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`), or wrong email/password at login (`INVALID_CREDENTIALS`) |
| 403 Forbidden | Token is valid, but the role is not allowed (`FORBIDDEN`, e.g. a `user` tries DELETE) |
| 409 Conflict | Register with an email that already exists (`EMAIL_ALREADY_EXISTS`) |

## New files in Week 6

| File | Responsibility |
|------|----------------|
| `users.sql` | Creates the `users` table (unique email, `password_hash`, role `user`/`admin`, default `user`) |
| `make-admin.sql` | Changes `admin@example.com` to role `admin` for testing |
| `config/auth.js` | Reads `JWT_SECRET` and `JWT_EXPIRES_IN` from `.env`; server stops if the secret is missing |
| `models/userModel.js` | User SQL: `findByEmail`, `findById`, `create` (parameterized, hash never returned to clients) |
| `controllers/authController.js` | `register` (bcrypt.hash), `login` (bcrypt.compare + jwt.sign), `me` |
| `routes/auth.js` | `/auth/register`, `/auth/login`, `/auth/me` |
| `middleware/authenticate.js` | Reads `Authorization: Bearer <token>`, `jwt.verify`, sets `req.user`, else 401 |
| `middleware/authorize.js` | `authorize("admin")`: role in `req.user` must be allowed, else 403 |
| `middleware/validateBody.js` | Shared Joi middleware (Movie and auth bodies) |
| `validation/authValidation.js` | Joi: valid email (trimmed, lower case), password 8–72 characters, no extra fields (no `role`) |

The JWT payload is `{ id, email, role }` plus `iat`/`exp`. It never contains the password,
the hash or the secret, because a JWT is only signed, not encrypted.

## Setup

1. In pgAdmin (database `backend_course`) run `users.sql` once. (`database.sql` still resets only `movies`.)
2. Copy `.env` from Week 5 and add two lines (see `.env.example`):
   ```
   JWT_SECRET=a-long-random-development-secret
   JWT_EXPIRES_IN=1h
   ```
   `.env` is in `.gitignore`, never commit it. Restart the server after changing it.
3. `npm install` and `npm start` → http://localhost:3001
4. In `requests.http` run tests 1–4 (register), then run `make-admin.sql` in pgAdmin,
   then the rest. Logins 5 and 6 are named requests (`# @name userLogin`, `# @name adminLogin`),
   so `{{userToken}}` and `{{adminToken}}` are filled in automatically.

## Git checkpoints

1. `Week 6: start from working Week 5 backend`
2. `Add users, registration and login with bcrypt and JWT`
3. `Protect movie routes with authenticate and authorize`
