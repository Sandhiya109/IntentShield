# IntentShield Frontend

React + TypeScript + Vite frontend for **IntentShield — AI-Powered Digital Consumer Protection Platform**.

## Running locally

```bash
cd frontend
npm install
npm run dev
```

The development server runs at `http://localhost:5173`.

## Production build & typecheck

```bash
npm run typecheck
npm run build
npm run preview
```

## Connecting to the Flask backend

By default, the API layer calls `http://localhost:5000`. You can configure a different URL either:

1. In the app via **Settings → Flask Backend Connection** (saved in `localStorage`), or
2. By creating `frontend/.env` from `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### Expected endpoints

- `GET /api/health` → `{ "status": "ok", "version": "1.0.0" }`
- `POST /api/analyze` → accepts `application/json` (URL only) or `multipart/form-data` (URL + optional `screenshot` file + `options` JSON string), returns a `ScanRecord`.
- `GET /api/scans` → returns `ScanRecord[]` or `{ "scans": ScanRecord[] }`.
- `GET /api/scans/:id` → returns a single `ScanRecord`.

### Data integrity note

Sample records in `src/data/demoData.ts` are strictly illustrative (`.example` domains) and clearly labeled **Demo Data** in the UI. Submitting a website URL never generates a fabricated risk score—when the Flask backend is offline, the scanner displays an honest connection status.
