# KhudaMukti — Member 4 Frontend (Next.js + TypeScript)

Built for **Anis Mahmud Ratul** (`23-51922-2`, Member 4) covering:
- **Deliveries** (`GET /deliveries/open`, `PATCH /deliveries/:id/accept`, `PATCH /deliveries/:id/status`, Admin `POST /deliveries`, `DELETE /deliveries/:id`)
- **Reviews** (`GET /reviews`, `GET /reviews/:id`, `POST /reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id`)
- **Audit Logs** (`GET /audit-logs` with expandable Old vs New JSON diff viewer & pagination)
- **Auth** (`POST /auth/login`, `POST /auth/register`, `GET /auth/me` with 1-click seeded demo account buttons)

The UI matches the updated KhudaMukti group design system: deep forest green (`#0d3b2e`), warm cream canvas (`#f7f6f0`), golden amber accents (`#f4b928`), `Bricolage Grotesque` display typography, perforated boarding-pass ticket cards with circular SVG ring gauges, segmented pill progress bars, and dark forest detail cards.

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

| Role | Email | What you can do in Member 4 UI |
|---|---|---|
| VOLUNTEER | `volunteer@khudamukti.test` | Browse open deliveries, accept tasks, advance `PICKED_UP` -> `DELIVERED` |
| RECEIVER | `receiver@khudamukti.test` | Create, view, edit, and delete own donor reviews after delivery |
| ADMIN | `admin@khudamukti.test` | Inspect paginated audit logs + JSON diffs, create/delete deliveries, delete reviews |
| DONOR | `donor@khudamukti.test` | Browse and read donor reviews |

## Note on Volunteer Accepted Tasks
The merged NestJS backend does not expose `GET /deliveries/my`. After a volunteer accepts a task or updates its status, this frontend caches the returned `Delivery` objects in `localStorage` (scoped by user ID) so accepted tasks stay visible across reloads.

## Scripts
- `npm run dev` — Start dev server on port 3001
- `npm run build` — Production build
- `npm run start` — Start production server on port 3001
- `npm run typecheck` — TypeScript strict check
