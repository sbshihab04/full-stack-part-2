# Week 2 – Screenshot guide (7 ta screenshot, ~15 minute)

**Screenshot nite:** `Win + Shift + S` → area select koro → notification e click → **Save** (💾).
Save korbe ei folder e: `C:\Users\sbshi\Full Stack part 2\week2\movie-api\screenshots`
File name **exactly** niche deya nam gula dao.

## Step 0: Ready hoe nao
1. VS Code → **File → Open Folder** → `Full Stack part 2\week2\movie-api` select koro.
2. Terminal kholo: **Ctrl + `**
3. Type koro: `npm install` → Enter.

## Step 1: Simple logger (1 ta screenshot)
1. Terminal e: `node app.js --simple-logger` → Enter.
2. `requests.http` kholo. Ei 4 tar upore **Send Request** click koro (ekta ekta kore):
   **#1 Get all movies**, **#2 Get one existing movie**, **#4 Create a valid movie**, **#11 Partially update a movie**.
3. Terminal e 4 line dekhbe (`GET /movies`, `GET /movies/1`, `POST /movies`, `PATCH /movies/1`).
   📸 Terminal ta capture koro → **`02-simple-logger-terminal.png`**
4. Server bondho koro: terminal e click kore **Ctrl + C**.

## Step 2: Morgan + shob test (6 ta screenshot)
1. Terminal e: `node app.js` → Enter. (Fresh start, tai data abar 5 ta movie.)
2. `requests.http` e **#1 theke #26 porjonto, upor theke niche**, protita **Send Request** click koro.
   Ei gulo te response asle screenshot nao (left e request + right e response dekha jay emon):

| Request | Dekhbe | File name |
|---|---|---|
| #6 Create an invalid movie | `400 Bad Request` + details | `03-post-invalid-400.png` |
| #8 Replace a movie with PUT | `200 OK` | `04-put-200.png` |
| #11 Partially update a movie | `200 OK`, year 2011 | `05-patch-200.png` |
| #16 Filter by genre and year | `200 OK`, 3 ta movie | `07-filter-200.png` |
| #22 Delete an existing movie | `204 No Content` | `06-delete-204.png` |

3. #26 shesh hole terminal e anek gula Morgan line dekhbe (rongin status code shoho).
   Terminal ta boro koro (panel er upor er border drag kore) jate shob line dekha jay.
   📸 Capture koro → **`01-morgan-terminal.png`**

## Shesh
Shob 7 ta file `screenshots` folder e ache kina dekho, tarpor amake bolo **"screenshots done"**. Ami PDF banay dibo.
