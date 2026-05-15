# Migration notes — Flask + Jinja → FastAPI + React

This document complements [PARITY.md](PARITY.md) (the feature-parity tracker). It explains **what physically moved**, **what's preserved**, and **how to safely delete the legacy folder** when you're ready.

---

## What got moved

| Before | After | Notes |
|---|---|---|
| `Skinlytics/` (Flask + Jinja + vanilla JS) | `api/` (FastAPI) + `web/` (React) | Full rewrite. Same DB schema, same business logic, same UX flows. |
| `skin Disease project/` (PyTorch training) | `ml/` | Renamed only. Training scripts unchanged except path constants now point at the shared `artifacts/` and `data/Disease_dataset/`. |
| `skin Disease project/models/best_efficientnetb0.pth` | `artifacts/best_efficientnetb0.pth` | The web app loads it from here on startup. |
| `skin Disease project/treatments.json` | `ml/treatments.json` (canonical) + copied into `api/app/ml/treatments.json` (used at runtime) | Two copies on purpose — `api/` is self-contained for deploy. |
| Jinja flash messages | Toast notifications via `sonner` | Strings preserved verbatim; see PARITY.md §3. |
| Flask-Login session cookies | JWT in `localStorage` (`skinlytics_token`) | Existing users transparently rehashed werkzeug → bcrypt on first login. |

---

## What's preserved

The new stack reads from **the same MySQL database** the legacy app wrote to. No data migration was needed.

- ✅ All registered users (passwords keep working — see "transparent rehash" in PARITY.md)
- ✅ All scan analyses (the legacy mock outputs render fine in the new ScanResult page)
- ✅ All blog posts and admin authorship
- ✅ All quiz questions, quiz results
- ✅ All products / skin types / ingredients (including uploaded product images)
- ✅ The seeded super-admin: `admin@skinlytics.com / admin123`

The Alembic baseline (`api/alembic/versions/0001_initial.py`) was stamped — meaning Alembic considers your existing schema as version `0001`. Migration `0002_analysis_topk` then added two additive columns (`top_predictions_json`, `treatment_key`) so the new analyzer's richer output can be served from the result page without re-running inference.

---

## What's *additive* beyond pure parity

Two columns on `analyses`:
- `top_predictions_json` — top-K predictions stored as JSON (so the result page can show the top-5 list)
- `treatment_key` — the lookup key into `treatments.json`

Plus the scan endpoint returns extra fields on top of the legacy shape: `all_conditions`, `treatment`, `treatment_key`, `confidence_tier`. The mock analyzer in legacy didn't have these.

---

## How to delete `Skinlytics/` safely

Once you've confirmed the new app does everything you need (use the live side-by-side: legacy on `:5000` if you still run it, new on `:5173`):

### Recommended sequence

1. **Close any IDE editors** that have files from `Skinlytics/` open (otherwise Windows refuses to delete the folder — file locks).
2. **Stop the legacy Flask server** if it's still running (Ctrl+C in its terminal).
3. **Optional: keep the embedded git history**. The legacy folder has its own `.git/` with all your real commits ("Restful API", "Social", "Super Admin Functionality", etc.). If you want that history, copy `Skinlytics/.git` somewhere safe before deleting:

   ```bash
   mkdir -p ../skinlytics_legacy_history
   cp -r "Skinlytics/.git" ../skinlytics_legacy_history/.git
   ```

4. **Delete the folder:**

   ```bash
   # Bash
   rm -rf Skinlytics

   # PowerShell
   Remove-Item -Recurse -Force Skinlytics
   ```

5. **Update `.gitignore`** — remove the `Skinlytics/` line at the bottom of `.gitignore` (it's now meaningless).

### What you'll lose

- The Jinja templates (already ported to React in `web/src/pages/`)
- The Flask routes (already ported to FastAPI in `api/app/routers/`)
- The vanilla JS in `app/static/js/main.js` (already replaced by React components in `web/src/components/feature/`)
- The legacy `.git` history (unless you copied it in step 3)
- The legacy `venv/` (Python packages — easy to reinstall if ever needed)
- Static images (`app/static/images/*.jpg`) — copy any you still want before deletion

### What you keep

- The new `api/`, `web/`, `ml/`, `artifacts/`, `data/`, `docs/` directories
- The MySQL database (untouched throughout)
- The new project's `.git/` history at the repo root

---

## Rollback (just in case)

If anything goes wrong with the new stack and you need the legacy app back temporarily:

1. Make sure you copied `Skinlytics/` (or at minimum `Skinlytics/.git/`) somewhere before deleting.
2. Restore the folder, `cd Skinlytics`, `python run.py` — it should boot on `:5000` exactly as before since the database schema is backwards-compatible (we only added two nullable columns to `analyses`).

The new Alembic migrations don't break the legacy app's `db.create_all()` either — those calls are idempotent.

---

## Endpoint mapping cheat-sheet

| Legacy URL | New URL | Notes |
|---|---|---|
| `POST /auth/login` (web) | `POST /auth/login` (JSON, returns JWT) | |
| `POST /auth/register` (web) | `POST /auth/register` (JSON) | New SPA auto-logs-in after register. |
| `POST /scan/` (web form) | `POST /scan/upload` (multipart) | Now runs **real PyTorch**, not a mock. |
| `POST /scan/upload-ajax` (legacy AJAX) | same as above — single endpoint | |
| `GET /scan/result/<id>` | `GET /scan/result/{id}` | Response includes top-5 + treatment + tier. |
| `POST /quiz/submit` (form) | `POST /quiz/submit` (JSON `{answers: {qid: "a/b/c"}}`) | Same scoring rule. |
| `POST /recommendation/` (form) | `GET /recommendations/{skin_type_id}` | |
| `POST /admin/blog/posts` etc. | identical paths, JSON or multipart per resource | |

For the full surface, hit the live Swagger at http://localhost:8000/docs.
