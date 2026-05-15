# Skinlytics — local setup

A FastAPI + React + PyTorch app that classifies skin disease images.

## 1. Install prerequisites

If you don't already have these:

1. **Python 3.12** — https://www.python.org/downloads/
   - During install, check **"Add Python to PATH"**.
2. **Node.js 20 LTS** — https://nodejs.org/
3. **XAMPP** — https://www.apachefriends.org/ (we only need its MySQL component)

Verify in PowerShell:

```powershell
python --version    # 3.12.x
node --version      # v20.x
npm --version       # 10.x
```

## 2. Extract the zip

Extract somewhere short, e.g. `C:\dev\skinlytics\`. **Avoid paths with spaces or OneDrive-synced folders** — they sometimes break Python venvs.

## 3. Start MySQL

1. Open **XAMPP Control Panel** (search Start menu).
2. Click **Start** on the **MySQL** row. Wait for the green "Running" indicator.
3. Open http://localhost/phpmyadmin in your browser.
4. Click **New** in the left sidebar, name the database `skinlytics`, click **Create**.

## 4. Backend setup (Terminal 1)

```powershell
cd C:\dev\skinlytics\api
.\venv\Scripts\Activate.ps1
```

**If you see "running scripts is disabled":**

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
# Type Y, then re-run the Activate.ps1 line above.
```

**If the bundled venv doesn't work** (e.g. `python` isn't found after activating, or alembic crashes with a missing module), recreate it — takes ~3 minutes:

```powershell
Remove-Item venv -Recurse -Force
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Once the venv is active and dependencies are installed, copy the env file and run the migrations:

```powershell
Copy-Item .env.example .env
python -m alembic upgrade head     # creates 8 DB tables
python seed.py                     # admin user + 5 default skin types
```

You should see `Created super-admin user (admin / admin123)` and `Inserted 5 default skin types`.

Now boot the API:

```powershell
python -m uvicorn app.main:app --reload
```

Watch for these lines in the log:

```
INFO  skinlytics.api: Upload dir: ...api\uploads
INFO  skinlytics.ml: ML model loaded: 10 classes      <-- the trained model
INFO  Application startup complete.
INFO  Uvicorn running on http://127.0.0.1:8000
```

The Swagger UI is at http://localhost:8000/docs. **Leave this terminal running.**

## 5. Frontend setup (Terminal 2 — new PowerShell window)

```powershell
cd C:\dev\skinlytics\web
npm run dev
```

**If `node_modules` from the zip is broken** (errors about missing modules or wrong arch):

```powershell
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force   # optional, prevents version drift
npm install
npm run dev
```

You should see:

```
VITE v5.x  ready in ~1s
Local: http://localhost:5173/
```

**Leave this terminal running.**

## 6. Open the app

http://localhost:5173

**Default super-admin (created by `seed.py`):**

- Email: `admin@skinlytics.com`
- Password: `admin123`
- Lands on the **admin dashboard** (forest-dark sidebar).

**Or register a fresh user** at http://localhost:5173/register — lands on `/scan` (the user-side skin analysis page).

---

## 7. Smoke test (do this in order)

- [ ] Home page loads with sage navbar + green leaf logo + "Skinlytics" wordmark.
- [ ] Click **Sign up** → register a new user with any email/password (≥6 chars). You should land on `/scan` and see a "Welcome" toast in the bottom-right.
- [ ] **Upload a real skin photo** (any close-up of skin, or a disease image from Google).
  - Preview card shows on the right. After ~200ms a green "Looks good · Skin coverage X% · sharpness Y" banner appears.
  - Click **Analyze**. The "Scanning skin…" overlay plays for 3 seconds, then a "Analyzing Your Skin" loader.
  - Around 5 seconds total → result page with disease name + confidence score + treatment text.
- [ ] **Upload a non-skin photo** (a car, a screenshot, a piece of paper).
  - Preview card shows an amber warning: "We can't analyze this photo" with a friendly reason ("This looks like a product or non-skin photo." etc.).
  - The Analyze button is disabled. Click "Pick another" to retry.
- [ ] Click the analyzed image on the result page → **lightbox** opens, image fills the screen. Press Esc to close.
- [ ] Take the **Quiz** at `/quiz` → 10 one-at-a-time questions → submit → see your skin type result.
- [ ] **Recommendations** at `/recommendations` → pick a skin type → see ingredients/products/tips grids.
- [ ] **Blog** at `/blog` → 6 articles → click one → detail page renders.
- [ ] Log out (avatar dropdown top-right → "Log out") → "You have been logged out." toast.
- [ ] Log in as `admin@skinlytics.com / admin123` → land directly on the admin dashboard.
- [ ] Click through the admin sidebar:
  - **Users** (super-admin only) — list of users with badge tags (Admin/User, Active/Banned)
  - **Blog Posts** — list + edit/delete
  - **Quiz Questions** — list + edit/delete
  - **Products** — list with thumbnails
  - **Skin Types** — 5 defaults
  - **Ingredients** — list

---

## 8. Common issues

| Symptom | Fix |
|---|---|
| `Can't connect to MySQL server on 'localhost'` | Open XAMPP, click Start on MySQL. |
| `Unknown database 'skinlytics'` | Create it in phpMyAdmin (step 3 above). |
| `Access denied for user 'root'` | XAMPP's default root password is empty. If you set a password, edit `api\.env` → `DATABASE_URL=mysql+pymysql://root:YOURPASS@localhost/skinlytics`. |
| `ML model loaded` line never appears | Check `artifacts\best_efficientnetb0.pth` exists (~16 MB). If missing, ask Abdul to send it. |
| `ModuleNotFoundError: No module named 'fastapi'` | The venv isn't active. Run `.\venv\Scripts\Activate.ps1` again. Your prompt should change to `(venv) PS ...`. |
| `Port 8000 is already in use` | `Get-NetTCPConnection -LocalPort 8000 \| ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }` |
| `Port 5173 is already in use` | Same one-liner with `5173`. |
| Browser shows white page | Check both terminals for errors. Hard-refresh: Ctrl+Shift+R. |
| Frontend says "Failed to fetch" / "Network Error" | The API isn't running on `:8000`. Check Terminal 1. |

## 9. To stop

Press `Ctrl+C` in each terminal. To shut down MySQL, click **Stop** in XAMPP.
