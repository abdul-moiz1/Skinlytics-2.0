# Skinlytics

AI-powered skin analysis and skincare recommendation platform. Upload a skin image, get a real PyTorch-based disease classification with treatment suggestions, take a quiz to determine your skin type, and browse personalized product recommendations and dermatology blog content.

> **Status: rewrite complete.** The legacy Flask + Jinja app is preserved as a reference in [`Skinlytics/`](Skinlytics/) (gitignored). The production app is now [`api/`](api/) (FastAPI + PyTorch) + [`web/`](web/) (React + Vite). See [docs/PARITY.md](docs/PARITY.md) — every row is ✅.

---

## Monorepo layout

```
skinlytics/
├── api/                FastAPI backend (Python) + real PyTorch inference
├── web/                React + Vite + TypeScript frontend (Tailwind + shadcn/ui)
├── ml/                 PyTorch training pipeline (EfficientNet-B0)
├── artifacts/          Trained model + metrics (best_efficientnetb0.pth, etc.)
├── data/               Disease_dataset/ (gitignored — point your dataset here)
├── docs/               PARITY.md migration tracker + MIGRATION.md notes
└── Skinlytics/         Legacy Flask app — reference only, safe to delete (see docs/MIGRATION.md)
```

## Stack

| Layer | Technology |
|---|---|
| **Backend (`api/`)** | FastAPI 0.115 · SQLAlchemy 2.0 · Alembic · Pydantic v2 · JWT auth · MySQL · PyTorch · Pillow |
| **Frontend (`web/`)** | React 18 · Vite · TypeScript · React Router 6 · Tailwind CSS · shadcn/ui-style primitives · TanStack Query · React Hook Form + Zod · axios · sonner |
| **ML (`ml/`)** | PyTorch · torchvision (EfficientNet-B0 transfer learning) · Streamlit (standalone classifier) |
| **Database** | MySQL (XAMPP works locally) |

The trained model lives at [`artifacts/best_efficientnetb0.pth`](artifacts/) and is loaded once on FastAPI startup — every `/scan/upload` runs real inference against it (no mock).

---

## Getting started

### Prerequisites
- **Python 3.10+** (3.12 verified)
- **Node.js 20+** with npm
- **MySQL 8.x** (or MariaDB) running on `localhost:3306`
- The trained checkpoint at `artifacts/best_efficientnetb0.pth` (already there if you trained it)

### 1. Database setup

Start MySQL (e.g. via XAMPP Control Panel). Make sure a database called `skinlytics` exists. The legacy Flask app already created it; if you're starting clean:

```sql
CREATE DATABASE skinlytics;
```

### 2. Backend (`api/`)

```bash
cd api
python -m venv venv
.\venv\Scripts\Activate.ps1      # PowerShell
# source venv/bin/activate       # bash on macOS/Linux
pip install -r requirements.txt
cp .env.example .env             # then edit if your DB has a password
alembic upgrade head             # creates/migrates schema
python seed.py                   # idempotent — admin user + 5 default skin types
uvicorn app.main:app --reload
```

- API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- The model loads once at startup — you'll see `ML model loaded: 10 classes` in the log.

**Default super-admin (from seed):** `admin@skinlytics.com / admin123`. Change the password after first login.

### 3. Frontend (`web/`)

In a second terminal:

```bash
cd web
npm install
npm run dev
```

App: http://localhost:5173. The `web/.env` is already set to `VITE_API_BASE_URL=http://localhost:8000`.

### 4. (Optional) ML training pipeline

If you want to retrain or evaluate the model:

```bash
cd ml
pip install -r requirements.txt
# Place your dataset at data/Disease_dataset/<class>/*.jpg
python train.py                  # writes artifacts/best_efficientnetb0.pth
python eval_test.py              # writes artifacts/test_metrics.json
```

### 5. (Optional) Standalone Streamlit classifier

```bash
cd ml
streamlit run streamlit_app.py
```

This runs the bare-bones single-image classifier UI that the new web app's analyzer was adapted from.

---

## Auth quick reference

- **Register / login** sets a JWT in `localStorage` (key: `skinlytics_token`).
- Protected routes (Scan, Quiz, history, etc.) require the token.
- `is_admin` flag → access to `/admin/*` (Blog, Quiz, Products, Skin Types, Ingredients).
- `is_super_admin` flag → access to `/admin/users` on top of admin.
- **Existing legacy users keep working** — their werkzeug-hashed passwords are auto-upgraded to bcrypt on first successful login.

---

## Documentation

- [docs/PARITY.md](docs/PARITY.md) — feature-by-feature migration tracker (100% ✅)
- [docs/MIGRATION.md](docs/MIGRATION.md) — summary of what moved, why, and how to delete the legacy folder safely
- API reference (live): http://localhost:8000/docs

## Deleting the legacy folder

Once you've confirmed the new app does everything you need, you can remove [`Skinlytics/`](Skinlytics/) entirely. See [docs/MIGRATION.md](docs/MIGRATION.md) for the exact command and what to back up first.
