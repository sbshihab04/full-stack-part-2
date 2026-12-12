-- Task 3.2: SQL CRUD tests. Run database.sql first, then run these
-- statements one at a time in pgAdmin Query Tool (select a statement, F5).

-- 1. Select all movies
SELECT *
FROM movies
ORDER BY id;

-- 2. Select one movie by id
SELECT *
FROM movies
WHERE id = 1;

-- 3. Insert a new movie (PostgreSQL creates the id)
INSERT INTO movies (
    title,
    director,
    release_year
)
VALUES (
    'Arrival',
    'Denis Villeneuve',
    2016
)
RETURNING *;

-- 4. Update a movie
UPDATE movies
SET release_year = 2017
WHERE id = 4
RETURNING *;

-- 5. Delete a movie
DELETE FROM movies
WHERE id = 4
RETURNING *;

-- 6. A constraint in action: NOT NULL rejects a movie without a director
-- (expected error: null value in column "director" ... violates not-null constraint)
INSERT INTO movies (title, release_year)
VALUES ('No Director', 2020);
