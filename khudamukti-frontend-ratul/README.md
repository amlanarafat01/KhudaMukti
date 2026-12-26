# KhudaMukti — Member 4 Frontend (Next.js + TypeScript)

Built for **Anis Mahmud Ratul** (`23-51922-2`, Member 4) covering:
- **Deliveries** (`GET /deliveries/open`, `GET /deliveries/my`, `GET /deliveries`, `GET /deliveries/:id`, `PATCH /deliveries/:id/accept`, `PATCH /deliveries/:id/status`, Admin `POST /deliveries`, `DELETE /deliveries/:id`)
- **Reviews** (`GET /reviews`, `GET /reviews/summary`, `GET /reviews/:id`, `POST /reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id`)
- **Audit Logs** (`GET /audit-logs` with server-side filters, inline field-by-field diff viewer, raw JSON toggle, copy JSON, CSV & JSON export)
- **Auth** (`POST /auth/login`, `POST /auth/register`, `GET /auth/me` with 1-click seeded demo accounts, password toggle, and auto-logout on `401`)

The UI matches the KhudaMukti group design system: deep forest green (`#0d3b2e`), warm cream canvas (`#f7f6f0`), golden amber accents (`#f4b928`), `Bricolage Grotesque` display typography, perforated ticket cards with SVG ring gauges, segmented progress bars, dark forest detail cards, custom confirmation modals, skeleton loaders, error/404 boundaries, and brand favicon.

## Run Locally

1. Start the KhudaMukti NestJS backend on `http://localhost:3000`:
   ```bash
   cd ../
   npm run start:dev
   ```

2. Install and run this Next.js frontend on `http://localhost:3001`:
   ```bash
   cd khudamukti-frontend-ratul
   cp .env.example .env.local
   npm install
   npm run dev
   ```

3. Open http://localhost:3001

> **No CORS backend edits needed:** Next.js proxies `/api/proxy/*` to `http://localhost:3000/*` via `next.config.ts`. To point at another backend URL, update `BACKEND_API_URL` in `.env.local`.

## Seeded Demo Accounts (password: `Password@123`)

| Role | Email | Capabilities in Member 4 UI |
|---|---|---|
| VOLUNTEER | `volunteer@khudamukti.test` | Browse open deliveries, view assigned tasks, accept & advance `PICKED_UP` → `DELIVERED` |
| RECEIVER | `receiver@khudamukti.test` | View rating distribution, create/edit/delete own donor reviews |
| ADMIN | `admin@khudamukti.test` | Filter/export audit logs with inline diffs, manage all deliveries, moderate reviews |
| DONOR | `donor@khudamukti.test` | Browse and read community donor reviews |

## Backward Compatibility
If run against an older version of the backend without `GET /deliveries/my`, `GET /deliveries`, `GET /deliveries/:id`, or `GET /reviews/summary`, the frontend gracefully falls back to client-side summaries and `localStorage` caching.
