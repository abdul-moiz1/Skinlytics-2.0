# api/ — FastAPI backend

Empty in Phase 1. Implementation lands in Phase 2 of the migration.

Target stack: FastAPI · SQLAlchemy 2.0 · Alembic · Pydantic v2 · JWT auth · MySQL · PyTorch (real inference, replacing the legacy Flask mock).

See [../docs/PARITY.md](../docs/PARITY.md) for the migration tracker. Until parity = 100%, the legacy Flask app at [../Skinlytics/](../Skinlytics/) is the source of truth.

## Phase 2 outline

```
api/
├── pyproject.toml | requirements.txt
├── alembic.ini
├── alembic/
├── seed.py                      (port from Skinlytics/seed.py)
├── tests/
└── app/
    ├── main.py                  (FastAPI entrypoint, CORS, startup hook)
    ├── core/
    │   ├── config.py            (Pydantic Settings)
    │   ├── database.py          (SQLAlchemy engine + session)
    │   ├── security.py          (JWT, bcrypt)
    │   └── deps.py              (DI: get_db, get_current_user, get_current_admin)
    ├── models/                  (SQLAlchemy ORM split per resource)
    ├── schemas/                 (Pydantic request/response)
    ├── routers/                 (auth, scan, quiz, recommendation, blog, admin)
    └── ml/
        ├── analyzer.py          (real PyTorch inference, singleton)
        └── treatments.json      (copy from ../ml/treatments.json)
```
