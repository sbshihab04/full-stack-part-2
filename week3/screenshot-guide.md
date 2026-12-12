# Week 3 – Setup + 9 ta screenshot (≈ 20 minute)

Folder: `C:\Users\sbshi\Full Stack part 2\week3\fastapi-movies` (code ami already rekhe diyechi)

## A. Python ache ki na check (1 min)

1. VS Code e **File → Open Folder** → `week3\fastapi-movies` select koro.
2. **Terminal → New Terminal** (niche PowerShell khulbe).
3. Type koro: `python --version` → Enter.
   - `Python 3.13.x` ba `3.14.x` dekhle → **B** e jao.
   - Error ashle ba Microsoft Store khule gele → Python nai. Type koro:
     `winget install -e --id Python.Python.3.13` → Enter → "Y" chapo jodi jiggesh kore.
   - Install sesh hole **VS Code puro bondho kore abar kholo**, tarpor abar `python --version`.
   - (winget kaj na korle: python.org/downloads theke installer chalao, prothom screen e **"Add python.exe to PATH"** tick dao.)

## B. .venv + install (3 min) – ek line kore type koro

```
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Line er shuru te **(.venv)** dekhte hobe.

## C. Server chalao + Screenshot 1

```
python --version
uvicorn main:app --reload
```

`Uvicorn running on http://127.0.0.1:8000` dekhle →
**Win + Shift + S** → terminal (shathe (.venv), python version, Uvicorn line) select → Paint/Snipping e **Save as**:
`screenshots\01-setup-terminal.png`

(Shob screenshot `week3\fastapi-movies\screenshots\` folder e save korbe.)

## D. Swagger e test + screenshot

Browser e jao: **http://127.0.0.1:8000/docs**

**Screenshot 2:** page ta jemon ache (shob green/blue route dekha jay) → `02-swagger-overview.png`

Protita test er niyom: route er upor **click** → **Try it out** → value dao → **Execute** → niche scroll kore **Server response** (Code + Response body) dekha jay emon kore screenshot.

| # | Route e click | Ki dibe | Dekhbe | File name |
|---|---|---|---|---|
| 3 | **GET /movies/{movie_id}** | movie_id: `999` | 404 | `03-get-999-404.png` |
| 4 | **POST /movies** | Body te ache example ta-i rakho (Arrival, 2016, Sci-Fi) | 201 | `04-post-valid-201.png` |
| 5 | **POST /movies** | Body te `2016` muche likho `"not a year"` (quote shoho) | 422 | `05-post-invalid-422.png` |
| 6 | **PATCH /movies/{movie_id}** | movie_id: `1`, body: `{"year": 2011}` | 200, title Inception thakbe | `06-patch-200.png` |
| 7 | **DELETE /movies/{movie_id}** | movie_id: `3` | 204 | `07-delete-204.png` |
| 8 | **GET /movies** | min_year: `2010` | 200, shudhu 2010+ movie | `08-query-min-year-200.png` |
| 9 | **GET /movies** | min_year: `abc` | 422 | `09-query-invalid-422.png` |

Tip: ekta route e "Try it out" deya thakle abar dite hobe na, shudhu value bodlao → Execute.

## E. Sesh

1. Terminal e **Ctrl + C** (server bondho).
2. Amake bolo **"done"**. Ami screenshot gula diary te boshiye PDF banabo + GitHub e push korbo.
