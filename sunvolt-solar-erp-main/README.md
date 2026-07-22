# SunVolt Solar — Distribution ERP & CRM

A small internal ERP/CRM system for **SunVolt Solar**, a fictional solar inverter,
battery, and panel distribution business. It covers customer CRM, product & inventory
(with a full stock-movement audit trail), and sales challan flows, with role-based
access for Admin, Sales, Warehouse, and Accounts users.

The seed data reflects a real solar distributor's catalog — inverters, tubular and
lithium batteries, poly/mono solar panels, MPPT/PWM charge controllers, and BOS
accessories — plus a mix of retail, wholesale, and distributor customers, follow-up
notes, and one confirmed + one draft sales challan so the stock-deduction and
snapshot behavior is visible immediately after seeding.

## Demo video

A full screen recording of the app running locally — login, customer creation,
dashboard, product/stock view with low-stock filtering, and creating + confirming
a sales challan (showing live stock deduction) — is available here:

**[Watch the demo video](https://drive.google.com/file/d/1LXImsodj1j6bW4ArhhIhWcyKA5F0J93k/view?usp=sharing)**

## Tech stack

- **Backend:** Node.js, TypeScript, Express, PostgreSQL, Prisma ORM, JWT auth
- **Frontend:** React, TypeScript, Vite, React Router, Axios
- **Deployment target:** Render/Railway (backend), Vercel/Netlify (frontend), Neon/Supabase (DB)

## Project structure

```
mini-erp-crm/
├── backend/          # Express API
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── config/       # Prisma client singleton
│       ├── middleware/   # auth + error handling
│       ├── routes/       # auth, customers, products, challans, dashboard
│       └── server.ts
├── frontend/         # React app
│   └── src/
│       ├── api/          # axios client
│       ├── context/       # auth context
│       ├── components/    # layout, route guard
│       ├── pages/         # all screens
│       └── types/
└── postman_collection.json
```

## 1. Local setup

### Prerequisites
- Node.js 18+
- A PostgreSQL database (any of these work, all have free tiers):
  - [Neon](https://neon.tech) (recommended — fastest to set up)
  - [Supabase](https://supabase.com)
  - A local Postgres install

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: paste your DATABASE_URL, set a JWT_SECRET
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

The API runs on `http://localhost:4000`. Health check: `GET /health`.

**Test login credentials** (created by the seed script, password is the same for all):

| Role      | Email               | Password       |
|-----------|---------------------|----------------|
| Admin     | admin@sunvolt.in       | Password123!   |
| Sales     | sales@sunvolt.in       | Password123!   |
| Warehouse | warehouse@sunvolt.in   | Password123!   |
| Accounts  | accounts@sunvolt.in    | Password123!   |

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env if your backend isn't on localhost:4000
npm run dev
```

The app runs on `http://localhost:5173`.

### Note on this repo's schema.prisma

`schema.prisma` is set to `provider = "postgresql"` per the assignment spec. If you want
to try the app locally without setting up Postgres, you can temporarily change it to:

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

and set `DATABASE_URL="file:./dev.db"` in `.env` — then run the migrate/seed commands
above. Switch back to `postgresql` before deploying, since `Decimal` fields and some
query features behave differently on SQLite.

## 2. How environment variables are managed

- Backend: `.env` (gitignored) holds `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`,
  `PORT`, `CORS_ORIGIN`. `.env.example` documents the shape without real secrets.
- Frontend: `.env` holds `VITE_API_BASE_URL`, pointing at the backend's URL. Vite only
  exposes variables prefixed `VITE_` to client code.
- In production (Render/Vercel/etc.), the same variable names are set in the hosting
  platform's dashboard rather than committed to the repo.

## 3. Architecture overview

- **Auth:** JWT-based. `POST /auth/login` returns a signed token containing
  `{ id, email, role }`. The frontend stores it in `localStorage` and attaches it via an
  Axios request interceptor. `authenticate` middleware verifies the token on every
  protected route; `authorize(...roles)` middleware restricts specific routes (e.g. only
  Admin/Sales can create customers, only Admin/Warehouse can adjust stock).
- **Data integrity for stock:** `currentStock` on a product is never edited directly from
  the product edit form — it can only change through a `StockMovement` record (IN/OUT),
  created inside a Prisma `$transaction` alongside the product update, so the movement
  log and the stock count can never drift apart.
- **Sales challans:** Confirming a challan (either at creation or via the separate
  confirm endpoint) re-checks live stock and decrements it inside a transaction, writing
  a `StockMovement` per line item for auditability. Cancelling a `CONFIRMED` challan
  restores the stock it had reserved. Draft challans never touch inventory. Challan line
  items store a snapshot of the product's name/SKU/price at the time of the challan, so
  historical challans stay accurate even if a product is later renamed or repriced.
- **Pagination & search:** List endpoints (`/customers`, `/products`, `/challans`)
  support `page`, `limit`, and relevant `search`/`status`/`type` filters.

## 4. Deployment

Not deployed live for this submission — see "Known limitations" below for why, and
follow this guide if you want to deploy it:

1. **Database:** create a free Postgres instance on Neon or Supabase, copy the
   connection string.
2. **Backend:** push `backend/` to its own GitHub repo (or use a monorepo root
   directory setting), deploy to Render or Railway as a Node web service. Set
   `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` (your frontend's URL)
   as environment variables. Build command: `npm install && npx prisma generate && npm run build`.
   Start command: `npx prisma migrate deploy && npm start`.
   Run `npm run prisma:seed` once via the platform's shell/console to create test users.
3. **Frontend:** push `frontend/` similarly, deploy to Vercel or Netlify. Set
   `VITE_API_BASE_URL` to your deployed backend's URL. Build command: `npm run build`,
   output directory: `dist`.

## 5. Known limitations / incomplete parts

- **Not deployed live** — this was built and verified in a sandboxed environment without
  outbound access to Postgres hosts or the Prisma engine binary download host, so live
  deployment and end-to-end DB testing weren't possible here. The backend was verified
  with `tsc --noEmit` (compiles cleanly) and the frontend was verified with a full
  production build (`npm run build`, succeeds). Run `npx prisma generate` and
  `npx prisma migrate dev` in your own environment to finish setup — these are standard
  one-time Prisma steps.
- No PDF invoice export (listed as a bonus feature in the brief, not implemented).
- No product image upload to S3 (bonus feature, not implemented).
- No Docker setup or CI/CD pipeline (bonus features, not implemented).
- No automated tests (unit/integration) — given the time constraint, effort went into
  correctness of the core business logic (stock transactions) instead.
- The customer/product list "search" endpoints use Prisma's `contains` filtering, which
  is fine for this scale but isn't full-text search.
- No password reset / user self-signup flow — this is an internal tool, so users are
  provisioned via the seed script or directly by an Admin (there's no `POST /users`
  endpoint yet; that would be a natural next addition alongside a "Manage users" screen
  restricted to Admin).

## 6. Assumptions made

- Users are provisioned via the seed script rather than public self-signup, since this
  is an internal company tool.
- A challan can be saved as `DRAFT` (no stock impact) or created directly as
  `CONFIRMED` (stock deducted immediately) — the brief allowed both, so the frontend
  offers both as explicit actions.
- Cancelling a `CONFIRMED` challan restores stock, since blocking cancellation entirely
  seemed less useful for real operational corrections (e.g. a customer cancelling an
  order after confirmation).
