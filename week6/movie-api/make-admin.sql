-- Week 6: make one test user an admin (no admin UI is needed for the exercise).
-- Run AFTER admin@example.com has been registered with POST /auth/register.
-- Then log in again: an old token still contains the old role.

UPDATE users
SET role = 'admin'
WHERE email = 'admin@example.com';

SELECT
    id,
    email,
    role
FROM users
ORDER BY id;
