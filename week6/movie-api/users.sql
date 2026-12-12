-- Week 6: users table for authentication.
-- Run this file ONCE in pgAdmin Query Tool (database: backend_course).
-- (database.sql still resets only the movies table, so users are kept.)
--
-- email is UNIQUE, the password is stored only as a bcrypt hash,
-- and a new user gets the role 'user' by default.

CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT users_role_check
        CHECK (role IN ('user', 'admin'))
);

SELECT *
FROM users;
