# Study Diary – Week 6

**Course:** Backend Development  
**Topic:** Authentication and Authorization – Register → bcrypt → PostgreSQL → Login → JWT → Authentication → Authorization  
**GitHub repository:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week6

---

## Written answers to questions

### Short theory questions

**Password hashing: why hash passwords, and how is hashing different from encryption?** If the users table leaks (a backup, an SQL injection, a stolen laptop), plain-text passwords could be used at once, also on other sites where people reuse them. A bcrypt hash cannot be turned back into the password; the attacker would have to guess every password one by one, and bcrypt is slow on purpose (cost 10 = 2^10 rounds) and uses a random salt, so the same password gives a different hash each time. Hashing is one-way: there is no key to get the original back, the server only checks a login with bcrypt.compare(). Encryption is two-way: with the key the original text can be decrypted, so if the key leaks, every password leaks too.

**JWT: what does my backend store in the payload, and why?** My login creates jwt.sign({ id, email, role }, JWT_SECRET, { expiresIn: "1h" }), and jsonwebtoken adds iat (issued at) and exp (expires). The id says which user is calling (GET /auth/me reads the user with this id), the email is useful for logs and to show who is logged in, and the role lets authorize("admin") decide without a database query. exp makes the token stop working after one hour. There is no password, no hash and no secret in it, because a JWT is only signed, not encrypted: anyone can decode the payload, but nobody can change it without the secret.

**Authentication vs. authorization, with an example from my API.** Authentication answers "who are you?": the authenticate middleware checks the Bearer token and puts { id, email, role } in req.user. Authorization answers "are you allowed to do this?": authorize("admin") checks req.user.role. In my Movie API joe@example.com (role user) is authenticated, so he can POST, PUT and PATCH movies. When he tries DELETE /movies/4 he is still authenticated, but not authorized, because DELETE is admin only. admin@example.com passes both checks and can delete.

**HTTP status codes: 401 Unauthorized vs. 403 Forbidden.** 401 means authentication failed: the server does not know who you are, because the token is missing, not a Bearer token, has a wrong signature or has expired. Logging in again can fix it. 403 means the server knows exactly who you are, the token is valid, but your role is not allowed to do this operation. Logging in again with the same user does not help. In my API, DELETE without a token gives 401 AUTHENTICATION_REQUIRED and DELETE with Joe's user token gives 403 FORBIDDEN.

**JWT and roles: why can an old JWT still contain the role user after it is changed to admin?** The role is copied into the token when it is created at login, and the server does not look at the database again in authenticate; it only checks the signature and exp. The token is a signed copy of the data at that moment, so changing the users table does not change tokens that already exist. I tested this: I logged in as admin@example.com before running make-admin.sql, and that old token still got 403 on DELETE. After logging in again the new token had role admin and DELETE worked. The same is true the other way: if an admin is downgraded, the old token keeps admin rights until it expires, which is one reason to keep the lifetime short (1h).

## Exercises, relevant code, explanations and screenshots

**GitHub:** https://github.com/sbshihab04/full-stack-part-2/tree/main/week6

I continued with my Week 5 project (modular Express + PostgreSQL + Joi, ES Modules) and copied it to week6/movie-api. Authentication is added to the same project, not a separate application. My PostgreSQL runs on port 5433 with the backend_course database.

### Start from a working backend and install the libraries

Before adding anything I started the copied project and checked that the server starts, the database connection works, GET works and I can create, update and delete a movie. That state is the first Git commit "Week 6: start from working Week 5 backend". Then I installed the two new libraries (dotenv was already used):

```js
npm install bcrypt jsonwebtoken
```

### Users table in PostgreSQL

users.sql creates the table in pgAdmin Query Tool. email is UNIQUE, only the bcrypt hash is stored, a new user gets role 'user' by default and the CHECK allows only 'user' and 'admin'. database.sql still resets only the movies table, so my users are not deleted when I reset the movies.

```js
CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'))
);
```

### JWT configuration in .env

I copied my .env from Week 5 and added two lines. The secret is a long random string that exists only in my .env; .gitignore contains node_modules/ and .env, so it never goes to GitHub. config/auth.js reads both values, and the server refuses to start if JWT_SECRET is missing, so there is no weak default secret in the code.

```js
# .env (not in Git)
JWT_SECRET=<long random development secret>
JWT_EXPIRES_IN=1h

// config/auth.js
export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing. Add it to the .env file and restart.");
}
```

### User model

models/userModel.js follows the same pattern as movieModel.js: all user SQL is there, with $1, $2 parameters. findByEmail is the only query that returns password_hash (login needs it for bcrypt.compare). create and findById return only id, email, role and createdAt, so the hash cannot reach a client by mistake. The INSERT does not send role, so PostgreSQL uses DEFAULT 'user'.

```js
export async function create(email, passwordHash) {
  const result = await pool.query(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING id, email, role, created_at AS "createdAt"`,
    [email, passwordHash]
  );
  return result.rows[0];
}
```

### Registration and login

controllers/authController.js has register, login and me. Register checks if the email already exists (409), hashes the password with bcrypt and returns the user without the hash (201). Login finds the user, compares the password with the stored hash and creates a JWT that expires in one hour. A wrong password and an unknown email both return the same 401 "Email or password is incorrect", and for an unknown email bcrypt still compares against a dummy hash, so an attacker cannot find out which emails are registered.

```js
// register
const passwordHash = await bcrypt.hash(password, 10);
const user = await User.create(email, passwordHash);
res.status(201).json(user);          // { id, email, role, createdAt }

// login
const user = await User.findByEmail(email);
const passwordMatches = await bcrypt.compare(
  password, user ? user.password_hash : DUMMY_HASH);
if (!user || !passwordMatches) {
  return sendError(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect");
}
const token = jwt.sign(
  { id: user.id, email: user.email, role: user.role },
  JWT_SECRET,
  { expiresIn: JWT_EXPIRES_IN, algorithm: "HS256" });
res.json({ token });
```

The router routes/auth.js is connected in app.js with app.use("/auth", authRouter), next to the existing app.use("/movies", movieRouter); the 404 and error handlers stay last.

Optional extension: I validate the register and login bodies with Joi, the same way as movies. The general part of validateMovie moved to middleware/validateBody.js, so both use the same code. The email must be valid and is trimmed and stored in lower case (Joe@Example.com and joe@example.com are the same user), the password must be 8–72 characters (bcrypt only uses 72 bytes), and extra fields are rejected, so nobody can register with "role": "admin". I also added GET /auth/me, which returns the logged-in user from the database.

### Authentication middleware

middleware/authenticate.js reads the Authorization header, checks that it is "Bearer <token>", verifies the token with the secret and stores the verified user in req.user. jwt.verify also checks exp, so an expired token fails. Every failure returns 401 with a clear code.

```js
export default function authenticate(req, res, next) {
  const [scheme, token] = (req.get("Authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return sendUnauthorized(res, "AUTHENTICATION_REQUIRED", "A Bearer token is required");
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    req.user = { id: payload.id, email: payload.email, role: payload.role };
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return sendUnauthorized(res, "TOKEN_EXPIRED", "The token has expired, log in again");
    }
    return sendUnauthorized(res, "INVALID_TOKEN", "The token is invalid");
  }
}
```

### Role-based authorization and protected routes

middleware/authorize.js works like validateMovie(schema): authorize("admin") returns a middleware function. It runs after authenticate and returns 403 if req.user.role is not in the allowed list. In routes/movies.js I used the suggested access rules:

| Operation | Access | Middleware chain |
|---|---|---|
| GET /movies, GET /movies/:id | Public | (validateMovieId) → Controller |
| POST /movies | Logged-in user | authenticate → validateMovie → Controller |
| PUT, PATCH /movies/:id | Logged-in user | authenticate → validateMovieId → validateMovie → Controller |
| DELETE /movies/:id | Admin only | authenticate → authorize("admin") → validateMovieId → Controller |

```js
router.get("/", getMovies);
router.post("/", authenticate, validateMovie(movieCreateSchema), addMovie);
router.delete("/:id", authenticate, authorize("admin"), validateMovieId, deleteMovie);

export default function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: { code: "FORBIDDEN",
        message: `This operation requires role: ${allowedRoles.join(" or ")}` } });
    }
    next();
  };
}
```

The order matters: authentication runs first, so a request without a token never reaches validation, the Controller or the database. A user with a valid token but a bad body still gets 400 from Joi.

### Testing with REST Client

requests.http has 23 requests in order. The two logins are named requests, so REST Client reads the tokens from their responses and I do not have to copy tokens by hand:

```js
### 5. Login as user
# @name userLogin
POST {{baseUrl}}/auth/login
Content-Type: application/json

{ "email": "joe@example.com", "password": "mySecret123" }

### 6. Login as admin
# @name adminLogin
POST {{baseUrl}}/auth/login
...

@userToken = {{userLogin.response.body.$.token}}
@adminToken = {{adminLogin.response.body.$.token}}

### 20. DELETE with user token -> 403
DELETE {{baseUrl}}/movies/4
Authorization: Bearer {{userToken}}
```

I registered joe@example.com and admin@example.com, then made the second one an admin directly in PostgreSQL with make-admin.sql and logged in again to get a token with the new role:

```js
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
SELECT id, email, role FROM users;
```

In pgAdmin the password_hash column contains a 60-character bcrypt hash that starts with $2b$10$ ($2b = bcrypt version, 10 = cost), never the password itself:

![users table in pgAdmin: the password is stored only as a bcrypt hash, and admin@example.com has role admin after make-admin.sql.](movie-api/screenshots/01-pgadmin-users-hash.png)
*Screenshot 1. users table in pgAdmin: the password is stored only as a bcrypt hash, and admin@example.com has role admin after make-admin.sql.*

![POST /auth/login with correct credentials returns 200 and a JWT (a test token that expires after one hour).](movie-api/screenshots/02-login-token.png)
*Screenshot 2. POST /auth/login with correct credentials returns 200 and a JWT (a test token that expires after one hour).*

![POST /movies without a token: authenticate stops the request with 401 AUTHENTICATION_REQUIRED.](movie-api/screenshots/03-post-no-token-401.png)
*Screenshot 3. POST /movies without a token: authenticate stops the request with 401 AUTHENTICATION_REQUIRED.*

![DELETE /movies/4 with Joe's user token: the token is valid, but the role is not admin, so authorize returns 403 FORBIDDEN.](movie-api/screenshots/04-delete-user-token-403.png)
*Screenshot 4. DELETE /movies/4 with Joe's user token: the token is valid, but the role is not admin, so authorize returns 403 FORBIDDEN.*

![DELETE /movies/4 with the admin token: 204 No Content, the movie is deleted.](movie-api/screenshots/05-delete-admin-204.png)
*Screenshot 5. DELETE /movies/4 with the admin token: 204 No Content, the movie is deleted.*

### Required tests

I ran the whole file from top to bottom after running database.sql (movies 1–3) and users.sql (empty users table). All results match:

| Test | Expected | Result |
|---|---|---|
| Register a new user | User created | 201, { id, email, role: "user", createdAt }, no password |
| Register the same user again | Rejected | 409 EMAIL_ALREADY_EXISTS |
| Inspect user in PostgreSQL | bcrypt hash | $2b$10$… (60 characters) |
| Login with correct credentials | JWT returned | 200 { "token": "eyJhbGci…" } |
| Login with incorrect password | 401 | 401 INVALID_CREDENTIALS |
| Login with unknown user | 401 | 401 INVALID_CREDENTIALS (same message) |
| Public route without token | Success | GET /movies 200 |
| Protected route without token | 401 | POST /movies 401 AUTHENTICATION_REQUIRED |
| Protected route with valid user token | Success | POST 201, PATCH 200, PUT 200 |
| Admin-only route with user token | 403 | DELETE 403 FORBIDDEN |
| Admin-only route with admin token | Success | DELETE 204, then GET 404 |

Extra checks: a fake token and a token signed with another secret give 401 INVALID_TOKEN, an expired token gives 401 TOKEN_EXPIRED, invalid register/login bodies give 400 from Joi, GET /auth/me returns the user without the hash, and a token created before the role change still gets 403 on DELETE.

### Submission checklist

- Passwords are not stored in plain text: only bcrypt hashes in password_hash.
- Password hashes are not returned to clients: the model returns only id, email, role, createdAt.
- The JWT secret is not hard-coded: it is read from .env, and the server stops if it is missing.
- .env is not committed: .gitignore has node_modules/ and .env; only .env.example is in Git.
- Public routes work without a token, protected routes return 401 without a valid token, DELETE returns 403 for a user and works for an admin.

### What I learned

- **The full flow.** Register → bcrypt → PostgreSQL → login → JWT → authenticate → authorize. Each step is small and I tested it before going to the next.
- **Authentication is just middleware.** Because the Week 5 project was modular, protecting a route was one extra function name in the Router.
- **A JWT is a signed snapshot.** The server trusts what is inside until it expires, so the role in an old token does not change with the database.
- **Same answer for every login failure.** The client should not learn whether an email exists.
- **Secrets belong in .env.** The code only says where the secret comes from, never what it is.

---

## Sources

- Course material: Backend Development, Week 6 exercise.
- bcrypt (npm package): https://www.npmjs.com/package/bcrypt
- jsonwebtoken (npm package): https://www.npmjs.com/package/jsonwebtoken
- JWT introduction, jwt.io: https://jwt.io/introduction
- MDN Web Docs, HTTP authentication: https://developer.mozilla.org/en-US/docs/Web/HTTP/Authentication
- REST Client extension for VS Code: https://github.com/Huachao/vscode-restclient
- Claude (AI assistant) – used to explain concepts, help write and debug the code, and help structure the diary. I ran all the code myself, took the screenshots, tested every endpoint and reviewed the results.
