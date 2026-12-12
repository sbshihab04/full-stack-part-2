# Week 4 – PostgreSQL install + 7 ta screenshot (≈ 45–60 minute)

Folder: `C:\Users\sbshi\Full Stack part 2\week4\movie-api` (code ami already rekhe diyechi)

> **Password niyom:** tomar PostgreSQL password **kauke pathabe na** (amake-o na), GitHub e dibe na, screenshot e jeno na thake. `.env` file open rekhe kokhono screenshot nibe na.

---

## A. PostgreSQL + pgAdmin install (15–20 min)

1. Browser e jao: **https://www.postgresql.org/download/windows/** → **"Download the installer"** (EDB) → shobcheye notun version er **Windows x86-64** button e click.
2. Download hole `.exe` file e **double-click** → "Yes" (admin permission).
3. Installer e **Next** chapte thako, ei gula kheyal koro:
   - **Select Components:** `PostgreSQL Server`, `pgAdmin 4`, `Command Line Tools` tick thakbe. **Stack Builder er tick tule dao** (lagbe na).
   - **Password:** ekta password dao (duibar). **Eita ekta kagoje/password manager e likhe rakho.** Eitai `postgres` user er password, pore `.env` e lagbe.
   - **Port:** je number dekhay (shadharonoto `5432`, kintu `5433` dile **5433-i rakho**) – number ta likhe rakho, `.env` e lagbe.
   - **Locale:** Default rakho.
4. **Next → Next → Finish.** (Shesh e Stack Builder chalate bolle tick tule Finish.)

## B. pgAdmin e check + database banano (5 min)

1. Start menu te **pgAdmin 4** likhe kholo.
2. Jodi **master password** chay → notun ekta password dao (eita shudhu pgAdmin er bhitorer saved password protect kore; PostgreSQL er password theke alada).
3. Bame **Servers** e click → **PostgreSQL** e click → PostgreSQL er password chaibe → dao (chaile "Save password" tick dite paro) → OK.
4. Ekhon expand korle dekhbe: **Databases**, **Login/Group Roles**, **Tablespaces**. ✅
5. **Databases** e **right-click → Create → Database…** → Database: `backend_course` → **Save**.
6. Notun **backend_course** e click (select) → upore menu **Tools → Query Tool**. (Upore tab e `backend_course/postgres@PostgreSQL` dekhte hobe.)

## C. Table banao + Screenshot 1 & 2 (5 min)

1. Query Tool e upore **folder icon (Open File)** → `week4\movie-api\database.sql` select. (Na hole VS Code theke file er shob text copy → Query Tool e paste.)
2. **F5** chapo (ba ▶ Execute button).
3. Niche **Data Output** e 3 ta movie dekhbe (Inception, The Matrix, Parasite).
4. **Screenshot 1:** Win + Shift + S → pgAdmin window (bame tree te backend_course + SQL + niche 3 row) → save: `screenshots\01-pgadmin-table-rows.png`
5. Query Tool er shob lekha muche (Ctrl + A, Delete) ei ta paste koro:

   ```sql
   INSERT INTO movies (title, director, release_year)
   VALUES ('Arrival', 'Denis Villeneuve', 2016)
   RETURNING *;
   ```

   **F5** → niche id 4 Arrival row.
6. **Screenshot 2:** → `screenshots\02-sql-insert-returning.png`
7. **Reset:** abar `database.sql` open kore **F5** (abar 3 ta movie). Eta zaruri, karon API test gula id 1–3 theke shuru dhore.

(Shob screenshot `week4\movie-api\screenshots\` folder e save korbe.)

## D. Express connect (5 min)

1. VS Code e **File → Open Folder** → `week4\movie-api`.
2. **Terminal → New Terminal**, ek line kore:

   ```powershell
   Copy-Item .env.example .env
   npm install
   ```

3. Bame **.env** file kholo → `PGPASSWORD=your_actual_password` er jaygay **tomar PostgreSQL password** likho 
   **Port 5433 hole** `PGPORT=5432` ke `PGPORT=5433` koro.
   → **Ctrl + S** → **.env tab ta bondho koro** (screenshot e jeno na ashe).
4. Terminal e: `node app.js` → `Movie API running on http://localhost:3001` dekhbe.

## E. REST Client test + Screenshot 3, 4, 5 (10 min)

`requests.http` kholo. Protita `###` er niche **"Send Request"** e click → dane response.

| # | Kon request | Dekhbe | File name |
|---|---|---|---|
| 3 | **1. Database health** | 200, `"status": "ok"` | `03-health-200.png` |
| 4 | **6. Create a valid movie** | 201, id 4 | `04-post-201.png` |
| 5 | **10. Incomplete PUT** | 400 VALIDATION_ERROR | `05-put-incomplete-400.png` |

**Niyom:** 1 theke 26 porjonto **upor theke niche, order e** shob Send koro (screenshot shudhu upore 3 tar). Screenshot e request (bame) + response (dane, status line shoho) dekha jabe emon kore nao.

Kono jaygay `"password authentication failed"` terminal e dekhle → `.env` er password bhul, thik kore server abar chalao.

## F. pgAdmin e API er change + Screenshot 6 (2 min)

pgAdmin Query Tool e shob muche likho → **F5**:

```sql
SELECT * FROM movies ORDER BY id;
```

Dekhbe: id 1 Inception 2011, id 2 The Matrix Reloaded, id 3 nai, id 4 Arrival, id 5 "Robert'); DROP TABLE…" (eta SQL injection test – table thik ache!).

**Screenshot 6:** → `06-pgadmin-after-api.png`

## G. Persistence proof + Screenshot 7 (3 min) ⭐

1. VS Code terminal e **Ctrl + C** (server bondho).
2. Abar likho `node app.js` → Enter.
3. `requests.http` er shesh e **27. After restarting Express** → Send Request → 200, Arrival dekhabe.
4. **Screenshot 7:** terminal (Ctrl + C er por abar `Movie API running…`) + dane 200 Arrival response, eksathe → `07-persistence-restart.png`

## H. Sesh

1. Terminal e **Ctrl + C**.
2. Amake bolo **"done"**. Ami screenshot gula diary te boshiye Word + PDF abar banabo, aar GitHub e push korbo.
