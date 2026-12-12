-- Week 5: movies table for the Movie API (title/director now VARCHAR(255),
-- the same 255-character limit as the Joi schemas)
-- Run this file in pgAdmin Query Tool (database: backend_course).
-- It deletes the old table, creates it again and adds 3 seed movies,
-- so running it again always gives the same starting data.

DROP TABLE IF EXISTS movies;

CREATE TABLE movies (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    director VARCHAR(255) NOT NULL,
    release_year INTEGER NOT NULL
);

INSERT INTO movies (
    title,
    director,
    release_year
)
VALUES
    ('Inception', 'Christopher Nolan', 2010),
    ('The Matrix', 'The Wachowskis', 1999),
    ('Parasite', 'Bong Joon-ho', 2019);

SELECT *
FROM movies
ORDER BY id;
