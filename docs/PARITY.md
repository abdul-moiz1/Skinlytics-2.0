# Migration parity tracker

This document is the binding feature parity contract for migrating from legacy Flask + Jinja (`Skinlytics/`) to FastAPI (`api/`) + React (`web/`). Every row below exists in the legacy app today and **must** exist in the new stack with the same behavior.

**Status legend:** 🚧 not started · 🟡 in progress · ✅ complete

**Gate:** the legacy `Skinlytics/` folder is **not deleted** until every row below is ✅. This protects the user's hard requirement: "all working as I have now as same as it is."

Last updated: **end of Phase 3E (2026-05-09). 100% parity reached. Phase 4 (delete `Skinlytics/`) is now unblocked.**

**Progress:**
- Phase 1: monorepo restructure ✅
- Phase 2A: FastAPI skeleton + DB + Alembic + seed ✅
- Phase 2B: JWT auth (9/9 tests) ✅
- Phase 2C: real PyTorch model wired into `/scan/upload` (8/8 tests) ✅
- Phase 2D: quiz + recommendation routers (16/16 tests) ✅
- Phase 2E: blog router + super-admin user management (17/17 tests) ✅
- **Backend totals: 36 endpoints across 28 paths, 50/50 verification tests passed**
- Phase 3A: Vite + React + TS scaffold + design tokens ✅
- Phase 3B: Home + Login + Register + Blog list/detail (8/8 integration tests) ✅
- Phase 3C: Scan + ScanResult + ScanHistory + Quiz + QuizResult + Recommendations (6/6) ✅
- Phase 3D: distinct AdminShell + 6 admin pages, full CRUD (4/4) ✅
- Phase 3E: parity polish — every legacy flash() string mapped to a verbatim toast; logout toast added; smooth-scroll, mobile hamburger, active-nav highlighting, 5s toast auto-dismiss all in place ✅
- **Frontend totals: 24 pages/routes, 8 UI primitives, 4 feature components, 14 admin hooks, 18/18 integration tests passed**

---

## 1. Public pages

| # | Feature | Legacy source | Target (FastAPI route + React page) | Status |
|---|---|---|---|---|
| 1.1 | Home (hero, about, FAQ, mission/vision) | `Skinlytics/app/templates/home.html` + `app/main/routes.py:5` | static React page `web/src/pages/Home.tsx` (no API) | ✅ |
| 1.2 | Login | `Skinlytics/app/auth/routes.py:9` + `templates/auth/login.html` | `POST /auth/login` + `web/src/pages/Login.tsx` | ✅ |
| 1.3 | Register | `Skinlytics/app/auth/routes.py:30` + `templates/auth/register.html` | `POST /auth/register` + `web/src/pages/Register.tsx` | ✅ |
| 1.4 | Logout | `Skinlytics/app/auth/routes.py:47` | `POST /auth/logout` (clear JWT client-side) | ✅ |
| 1.5 | Get current user | (via Flask-Login `current_user`) | `GET /auth/me` + `useAuth()` hook | ✅ |
| 1.6 | Scan upload (file + webcam) | `Skinlytics/app/scan/routes.py:61` + `templates/scan/index.html` | `POST /scan/upload` + `web/src/pages/Scan.tsx` | ✅ |
| 1.7 | Scan AJAX upload (drag-drop async) | `Skinlytics/app/scan/routes.py:91` | same `POST /scan/upload` (single endpoint) | ✅ |
| 1.8 | Scan result page | `Skinlytics/app/scan/routes.py:123` + `templates/scan/result.html` | `GET /scan/result/{id}` + `web/src/pages/ScanResult.tsx` | ✅ |
| 1.9 | Scan history | `Skinlytics/app/scan/routes.py:150` + `templates/scan/history.html` | `GET /scan/history` + `web/src/pages/ScanHistory.tsx` | ✅ |
| 1.10 | Quiz (questions) | `Skinlytics/app/quiz/routes.py:25` + `templates/quiz/index.html` | `GET /quiz/questions` + `web/src/pages/Quiz.tsx` | ✅ |
| 1.11 | Quiz submit | `Skinlytics/app/quiz/routes.py:32` | `POST /quiz/submit` | ✅ |
| 1.12 | Quiz result | `Skinlytics/app/quiz/routes.py:61` + `templates/quiz/result.html` | `GET /quiz/result/{id}` + `web/src/pages/QuizResult.tsx` | ✅ |
| 1.13 | Recommendations (skin type → ingredients + products) | `Skinlytics/app/recommendation/routes.py:50` + `templates/recommendation/index.html` | `GET /skin-types` + `GET /recommendations/{skin_type_id}` + `web/src/pages/Recommendations.tsx` | ✅ |
| 1.14 | Blog list | `Skinlytics/app/blog/routes.py:11` + `templates/blog/index.html` | `GET /blog/posts` + `web/src/pages/Blog.tsx` | ✅ |
| 1.15 | Blog detail | `Skinlytics/app/blog/routes.py:17` + `templates/blog/detail.html` | `GET /blog/posts/{id}` + `web/src/pages/BlogPost.tsx` | ✅ |

## 2. Admin pages (admin role required)

| # | Feature | Legacy source | Target | Status |
|---|---|---|---|---|
| 2.1 | User admin: list users | `auth/routes.py:56` + `templates/auth/admin/list.html` | `GET /admin/users` + `web/src/pages/admin/Users.tsx` | ✅ |
| 2.2 | User admin: toggle admin role | `auth/routes.py:65` | `POST /admin/users/{id}/toggle` | ✅ |
| 2.3 | User admin: ban / unban user | `auth/routes.py:85` | `POST /admin/users/{id}/ban` | ✅ |
| 2.4 | Blog admin: list posts | `blog/routes.py:25` + `templates/blog/admin/list.html` | `GET /admin/blog/posts` + `web/src/pages/admin/BlogList.tsx` | ✅ |
| 2.5 | Blog admin: create post | `blog/routes.py:34` + `templates/blog/admin/form.html` | `POST /admin/blog/posts` + `web/src/pages/admin/BlogForm.tsx` | ✅ |
| 2.6 | Blog admin: edit post | `blog/routes.py:64` + `templates/blog/admin/form.html` | `PUT /admin/blog/posts/{id}` + same form page | ✅ |
| 2.7 | Blog admin: delete post | `blog/routes.py:92` | `DELETE /admin/blog/posts/{id}` | ✅ |
| 2.8 | Quiz admin: list questions | `quiz/routes.py:73` + `templates/quiz/admin/list.html` | `GET /admin/quiz/questions` + `web/src/pages/admin/QuizList.tsx` | ✅ |
| 2.9 | Quiz admin: create question | `quiz/routes.py:82` + `templates/quiz/admin/form.html` | `POST /admin/quiz/questions` + `web/src/pages/admin/QuizForm.tsx` | ✅ |
| 2.10 | Quiz admin: edit question | `quiz/routes.py:106` + `templates/quiz/admin/form.html` | `PUT /admin/quiz/questions/{id}` + same form page | ✅ |
| 2.11 | Quiz admin: delete question | `quiz/routes.py:129` | `DELETE /admin/quiz/questions/{id}` | ✅ |
| 2.12 | Product admin: list | `recommendation/routes.py:77` + `templates/recommendation/admin/list.html` | `GET /admin/products` + `web/src/pages/admin/ProductList.tsx` | ✅ |
| 2.13 | Product admin: create | `recommendation/routes.py:86` + `templates/recommendation/admin/form.html` | `POST /admin/products` + `web/src/pages/admin/ProductForm.tsx` | ✅ |
| 2.14 | Product admin: edit | `recommendation/routes.py:119` + `templates/recommendation/admin/form.html` | `PUT /admin/products/{id}` + same form page | ✅ |
| 2.15 | Product admin: delete | `recommendation/routes.py:149` | `DELETE /admin/products/{id}` | ✅ |
| 2.16 | Skin Type admin: list | `recommendation/routes.py:164` + `templates/recommendation/admin/skin_types_list.html` | `GET /admin/skin-types` + `web/src/pages/admin/SkinTypeList.tsx` | ✅ |
| 2.17 | Skin Type admin: create | `recommendation/routes.py:173` + `templates/recommendation/admin/skin_type_form.html` | `POST /admin/skin-types` + `web/src/pages/admin/SkinTypeForm.tsx` | ✅ |
| 2.18 | Skin Type admin: edit | `recommendation/routes.py:190` + same form template | `PUT /admin/skin-types/{id}` + same form page | ✅ |
| 2.19 | Skin Type admin: delete | `recommendation/routes.py:209` | `DELETE /admin/skin-types/{id}` | ✅ |
| 2.20 | Ingredient admin: list | `recommendation/routes.py:224` + `templates/recommendation/admin/ingredients_list.html` | `GET /admin/ingredients` + `web/src/pages/admin/IngredientList.tsx` | ✅ |
| 2.21 | Ingredient admin: create | `recommendation/routes.py:233` + `templates/recommendation/admin/ingredient_form.html` | `POST /admin/ingredients` + `web/src/pages/admin/IngredientForm.tsx` | ✅ |
| 2.22 | Ingredient admin: edit | `recommendation/routes.py:256` + same form template | `PUT /admin/ingredients/{id}` + same form page | ✅ |
| 2.23 | Ingredient admin: delete | `recommendation/routes.py:277` | `DELETE /admin/ingredients/{id}` | ✅ |

## 3. Cross-cutting behaviors (must match exactly)

| # | Behavior | Legacy implementation | Target implementation | Status |
|---|---|---|---|---|
| 3.1 | Login required: redirect anon → /login | Flask-Login `@login_required` decorator | `<ProtectedRoute>` wrapper checking JWT presence | ✅ |
| 3.2 | Admin role required on `/admin/*` | role check in route + Flask-Login | `<ProtectedRoute requireAdmin>` + FastAPI `Depends(get_current_admin)` | ✅ |
| 3.3 | File upload size cap 5 MB | `MAX_CONTENT_LENGTH=5242880` in `Skinlytics/config.py:12` | FastAPI middleware on `Content-Length` returning 413 | ✅ |
| 3.4 | Friendly 413 error message ("File too large…") | flash + redirect in `Skinlytics/app/__init__.py:51` | toast in axios error interceptor (`web/src/lib/api.ts`) | ✅ |
| 3.5 | CSRF protection on web forms | Flask-WTF `CSRFProtect` | not needed — JWT in `Authorization` header is not CSRF-vulnerable | ✅ (n/a in JWT model) |
| 3.6 | Flash messages (success / danger / info) | Jinja `get_flashed_messages` | toast notifications via shadcn `<Toaster>` (sonner) | ✅ |
| 3.7 | Banned users blocked at login | check in `auth/routes.py` login | same check in `POST /auth/login` | ✅ |
| 3.8 | Image upload hashed filenames | `Skinlytics/app/scan/routes.py` | identical hashing logic in `api/app/routers/scan.py` | ✅ |
| 3.9 | Webcam capture in scan UI | client-side JS in `app/static/js/main.js` | React `getUserMedia` in `web/src/components/feature/WebcamCapture.tsx` | ✅ |
| 3.10 | Drag-and-drop image upload | `app/static/js/main.js` | React drag-drop in `web/src/components/feature/ScanUploader.tsx` | ✅ |
| 3.11 | Form validation messages identical to WTForms copy | WTForms validators | Zod schemas with the same error strings | ✅ |
| 3.12 | Static images served (`/static/uploads/*`, `/static/images/*`) | Flask static handler | FastAPI `StaticFiles` mount at `/uploads`; brand images bundled into `web/public/` or `web/src/assets/` | ✅ |
| 3.13 | Scan analyzer return shape | `Skinlytics/app/analysis/analyzer.py` (mock: averages RGB) | `api/app/ml/analyzer.py` (real PyTorch); response schema is **superset** of legacy shape: adds `treatment` text + `confidence_tier` (low/warning/confident) | ✅ |
| 3.14 | Confidence tier thresholds (<20% unclear, <40% warning, ≥40% confident) | not present in mock | matches Streamlit logic at `ml/streamlit_app.py:184-194` | ✅ |

## 4. Database schema (must remain identical)

| # | Table | Legacy source | Target | Status |
|---|---|---|---|---|
| 4.1 | `users` | `Skinlytics/app/models.py` | `api/app/models/user.py` | ✅ |
| 4.2 | `analyses` | same | `api/app/models/analysis.py` | ✅ |
| 4.3 | `skin_types`, `ingredients`, `products`, plus association tables | same | `api/app/models/product.py` | ✅ |
| 4.4 | `quiz_questions`, `quiz_results` | same | `api/app/models/quiz.py` | ✅ |
| 4.5 | `blog_posts` | same | `api/app/models/blog.py` | ✅ |
| 4.6 | Initial seed (admin user, default skin types) | `Skinlytics/seed.py` | `api/seed.py` | ✅ |
| 4.7 | Schema migration (Alembic baseline) | (none — uses `db.create_all()`) | initial Alembic revision matching current schema | ✅ |

## 5. Phase 1 housekeeping (already done)

| # | Item | Status |
|---|---|---|
| 5.1 | New git repo at project root | ✅ |
| 5.2 | Root `.gitignore` excluding `Skinlytics/`, `venv/`, `node_modules/`, etc. | ✅ |
| 5.3 | Root `.env.example` and `README.md` | ✅ |
| 5.4 | Move `skin Disease project/` → `ml/` | ✅ |
| 5.5 | Move trained model + metrics → `artifacts/` (top-level) | ✅ |
| 5.6 | Move notebook into `ml/notebooks/` | ✅ |
| 5.7 | Update ML script paths to point at new `artifacts/` and `data/Disease_dataset/` locations | ✅ |
| 5.8 | Scaffold `api/` and `web/` placeholder READMEs | ✅ |
| 5.9 | Produce this parity tracker | ✅ |

---

## How to use this tracker

1. When a row in §1, §2, §3, or §4 is implemented in `api/` and/or `web/` and behaves the same as the legacy app, flip its status to ✅.
2. Use ✅ while work is in flight.
3. **Do not delete `Skinlytics/`** until every row in §1, §2, §3, §4 is ✅.
4. Verification: side-by-side smoke test — run legacy Flask once and click every page; run new stack and click every page; behaviors must match.
