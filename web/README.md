# web/ — React frontend

Empty in Phase 1. Implementation lands in Phase 3 of the migration (after the FastAPI backend is up).

Target stack: React 18 · Vite · TypeScript · React Router v6 · Tailwind CSS · shadcn/ui · TanStack Query · React Hook Form + Zod · axios.

See [../docs/PARITY.md](../docs/PARITY.md) for the migration tracker.

## Phase 3 outline

```
web/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── components.json              (shadcn/ui config)
├── index.html
├── public/
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── router.tsx               (React Router v6)
    ├── components/
    │   ├── ui/                  (shadcn-generated)
    │   ├── layout/              (Header, Footer, ProtectedRoute)
    │   └── feature/             (ScanUploader, WebcamCapture, QuizQuestion, ProductCard, ...)
    ├── pages/                   (~13 route pages incl. admin/)
    ├── lib/                     (api.ts, auth.ts, utils.ts)
    ├── hooks/                   (TanStack Query hooks)
    ├── types/
    └── styles/globals.css
```
