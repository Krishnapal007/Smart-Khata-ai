# Smart Khata AI

**AI-Powered Udhaar & Customer Credit Management System**
*Manage Udhaar. Track Payments. Grow Smarter.*

Smart Khata AI is a full-stack MERN application that replaces the paper credit ledger
("khata"/"bahi-khata") used by kirana stores, medical shops, electrical shops, and other
local businesses. It tracks customers, udhaar (credit given), payments, running balances,
reminders, and gives AI-backed business insights — all backed by a real MongoDB database
with proper authentication and authorization.

---

## 1. Project overview

- Two separate login systems: **Admin** (shop owner) and **Customer**.
- Every udhaar entry and every payment is a row in a single ledger (`Transaction` collection).
  The **backend is always the source of truth** for balances — the frontend never calculates
  money on its own.
- Payments cannot exceed a customer's outstanding balance (configurable), amounts must be
  greater than zero, and every financial write is validated server-side.
- An AI layer (optional) narrates business/customer insights and answers natural-language
  questions ("Show customers with outstanding balance above ₹5000") — grounded entirely in
  numbers computed from the database. If no AI key is configured, the app falls back to
  clear rule-based insights instead of crashing or faking data.
- Soft-deletion (`ARCHIVED`) is used for customers so ledger history is never lost.

## 2. Features

**Admin**
- Dashboard: 6 summary cards, 4 charts (monthly udhaar vs collection, payment method split,
  outstanding balance trend, customer payment activity), recent transactions, quick actions.
- Customers: add / edit / view / deactivate / archive, search, filter, sort, pagination,
  financial summary per customer, reset customer password, per-customer AI insight.
- Udhaar: add, categorize, set due dates, void (soft-cancel) entries.
- Payments: record full/partial payments (Cash / UPI / Card / Bank Transfer), receipts,
  void payments.
- Transactions: unified ledger table with filters, sorting, pagination, CSV/Excel export.
- Reminders: overview of customers with a balance due, days overdue, last reminder sent,
  configurable cooldown to prevent spamming, message templates.
- AI Insights: business summary, payment behavior, overdue analysis, reminder suggestions,
  and a natural-language query box.
- Reports: date-range filters, CSV / Excel / PDF export, trend charts.
- Notifications, audit log, and full shop/profile settings.

**Customer**
- Simplified dashboard: balance, total udhaar, total paid, next due date.
- Own transactions and payments only (enforced server-side, not just hidden in the UI).
- Notifications, downloadable/printable PDF statement, profile and password settings.

**Security**
- JWT auth, bcrypt password hashing, role-based middleware, per-request re-verification of
  role/status from the database (never trusts the JWT payload alone for authorization).
- A customer can never read another customer's data, even by editing IDs in the URL or API
  request — every customer-scoped query is filtered by the server using the token's own
  linked profile, not a client-supplied ID.
- Helmet, CORS allow-list, rate limiting (general + stricter on auth + AI), Zod input
  validation on every route, NoSQL-injection sanitization, generic error messages (no stack
  traces to the client).

## 3. Tech stack

**Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios, Recharts, React Hook Form +
Zod, Sonner (toasts), Lucide icons.

**Backend:** Node.js, Express, MongoDB + Mongoose, JWT, bcryptjs, dotenv, cors, helmet,
morgan, express-rate-limit, multer (uploads), pdfkit (PDF generation), zod (validation).

**AI layer:** thin HTTP abstraction over the Anthropic Messages API (or any OpenAI-compatible
endpoint), used only to (a) turn pre-computed numeric facts into a short narrative, and (b)
classify a natural-language question into one of a fixed set of safe, read-only query
intents. The AI **never** writes to the database and never invents figures — see
`server/services/aiService.js` and `server/services/insightsService.js`.

## 4. Architecture

```
Browser (React SPA)
   │  Axios (Bearer JWT)
   ▼
Express API (server/)
   │  Mongoose
   ▼
MongoDB
```

- `middleware/auth.js` re-loads the user from the DB on every request and attaches
  `req.user` (and `req.customer` for customer accounts) — routes never trust client input
  for identity or role.
- `services/balanceService.js` is the single place balances are computed
  (`balance = openingBalance + Σudhaar − Σpayments`, FIFO-settled for per-entry status).
- `utils/lock.js` serializes concurrent writes per customer so two simultaneous payment
  requests cannot both slip past the "can't exceed balance" check.
- `services/insightsService.js` computes all AI "facts" via real MongoDB queries;
  `services/aiService.js` only turns those facts into prose or classifies a question — it
  never touches the database directly.

## 5. Folder structure

```
smart-khata-ai/
├── server/
│   ├── config/         # env loading, MongoDB connection
│   ├── controllers/     # one file per resource
│   ├── middleware/       # auth, validation, rate limiting, error handling, uploads
│   ├── models/           # Mongoose schemas
│   ├── routes/           # Express routers
│   ├── services/         # balance calc, audit, notifications, reminders, AI, PDF
│   ├── utils/             # money/date formatting, pagination, CSV, security helpers
│   ├── validators/        # Zod schemas per resource
│   ├── seeds/              # seed.js — demo data
│   ├── tests/               # node:test integration tests
│   ├── uploads/              # runtime file uploads (gitignored)
│   ├── app.js / server.js
│   └── .env.example
└── client/
    ├── src/
    │   ├── assets/
    │   ├── components/    # shared/ (UI kit), admin/ (modals), customer/
    │   ├── context/        # AuthContext
    │   ├── layouts/          # AdminLayout, CustomerLayout
    │   ├── pages/             # auth/, admin/, customer/, shared/
    │   ├── routes/             # ProtectedRoute
    │   ├── services/           # api.js (axios), endpoints.js
    │   ├── utils/               # formatting, validators, download helper
    │   └── constants/
    └── .env.example
```

## 6. Installation

Requires **Node.js 18.17+** and a MongoDB connection string.

```bash
git clone <this-repo>
cd smart-khata-ai

# Backend
cd server
npm install
cp .env.example .env      # then edit .env — see section 8

# Frontend
cd ../client
npm install
cp .env.example .env      # defaults to http://localhost:5000/api, edit if needed
```

## 7. MongoDB setup

Any of the following work — the app uses standard Mongoose queries and aggregations with no
vendor-specific features:

- **Local MongoDB**: install MongoDB Community Server, then use
  `MONGO_URI=mongodb://127.0.0.1:27017/smart_khata_ai`.
- **MongoDB Atlas** (free tier is enough): create a cluster, a database user, allow your IP,
  and copy the connection string into `MONGO_URI`.
- **Docker**: `docker run -d -p 27017:27017 --name smart-khata-mongo mongo:7`.

> During development of this project, the API was also verified against **FerretDB**
> (a MongoDB-wire-compatible server) as a lightweight local stand-in — every endpoint,
> the automated test suite, and the seed script were run against it successfully. Any
> genuine MongoDB 5+ deployment is supported.

## 8. Environment variables

**`server/.env`** (copy from `server/.env.example`):

```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/smart_khata_ai
JWT_SECRET=<generate a long random string — see comment in .env.example>
JWT_EXPIRES_IN=1d
JWT_REMEMBER_EXPIRES_IN=30d
CLIENT_URL=http://localhost:5173

# Optional AI layer — leave AI_API_KEY empty to run with AI features gracefully disabled
AI_PROVIDER=anthropic
AI_API_KEY=
AI_MODEL=claude-sonnet-4-6
AI_BASE_URL=
AI_TIMEOUT_MS=20000

UPLOAD_DIR=uploads
AUTH_RATE_LIMIT_MAX=20
API_RATE_LIMIT_MAX=600
```

Generate a strong `JWT_SECRET` with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**`client/.env`** (copy from `client/.env.example`):
```
VITE_API_URL=http://localhost:5000/api
```

## 9. Seed the database

```bash
cd server
npm run seed
```

This creates **1 shop, 1 admin, 8 customers** (one deliberately inactive), a realistic spread
of udhaar and payment transactions over the last few months, a reminder, and a few
notifications. It is safe to re-run — it clears only its own previously-seeded demo shop
before recreating it, and never touches unrelated data.

## 10. Run the backend

```bash
cd server
npm run dev       # nodemon server.js — http://localhost:5000
# or
npm start         # node server.js (production)
```

## 11. Run the frontend

```bash
cd client
npm run dev        # Vite dev server — http://localhost:5173
```

## 12. Demo credentials

> **Development/demo credentials only** — created by `npm run seed`. Change or remove them
> before any real deployment.

**Admin**
```
Email:    admin@smartkhata.local
Password: Admin@12345
```

**Customers** (same password for all, log in with any phone number below)
```
Password: Customer@123

Rahul Sharma   – 9876543210
Priya Verma    – 9876543211
Amit Kumar     – 9876543212
Sunita Devi    – 9876543213
Vikram Singh   – 9876543214
Anjali Gupta   – 9876543215
Ramesh Yadav   – 9876543216
Kavita Joshi   – 9876543217  (seeded as INACTIVE, to demonstrate the deactivated-login path)
```

## 13. API overview

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/admin/login`, `POST /auth/customer/login`, `POST /auth/register`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password` |
| Customers (admin) | `GET/POST /customers`, `GET/PUT/DELETE /customers/:id`, `PATCH /customers/:id/status`, `POST /customers/:id/reset-password`, `GET /customers/:id/summary` |
| Transactions | `GET/POST /transactions`, `GET/PUT /transactions/:id`, `POST /transactions/:id/void` |
| Payments | `GET/POST /payments`, `GET /payments/:id`, `POST /payments/:id/void` |
| Dashboard | `GET /dashboard/admin`, `GET /dashboard/customer` |
| Reminders | `GET /reminders/overview`, `GET/POST /reminders`, `PATCH /reminders/:id/read` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Reports | `GET /reports/summary`, `GET /reports/monthly`, `GET /reports/export` |
| AI | `POST /ai/insights`, `POST /ai/query` |
| Statements | `GET /statements/customer/:id`, `GET /statements/customer/:id/pdf` |
| Search | `GET /search?q=` |
| Shop / Users / Audit | `GET/PUT /shop`, `PUT /users/profile`, `PUT /users/password`, `GET /audit-logs` |

Every list endpoint supports `page`, `limit`, and most support `search`/`sort`/date-range
filters. Full request/response shapes are visible directly in `server/validators/` and
`server/controllers/`.

## 14. Security

- Passwords are hashed with bcrypt (never stored or logged in plain text); a customer's
  auto-generated temporary password is shown to the admin **once**, in the response only.
- JWTs carry only `role` and `shopId`; the actual user, its current role, and its active
  status are re-read from MongoDB on every request.
- Logout revokes the specific token (by `jti`) via a short-lived `RevokedToken` collection.
- All request bodies/queries/params are validated with Zod and sanitized against NoSQL
  operator injection (`$where`, dotted keys, etc.).
- Rate limiting: a stricter limiter on `/auth/*` and `/ai/*`, a general limiter on the rest.
- File uploads are limited to 2 MB, restricted to JPG/PNG/WebP, verified by magic bytes (not
  just the claimed MIME type), and stored under randomly generated filenames.
- CORS only allows the origin(s) listed in `CLIENT_URL`.

## 15. AI configuration

AI is fully optional. With `AI_API_KEY` unset, every AI-related endpoint still works and
returns clear, deterministic, rule-based insights (see `services/insightsService.js`) — the
UI shows an "AI insights unavailable" banner in place of the narrative. Set the following to
enable narrative generation and smarter natural-language query classification:

```
AI_PROVIDER=anthropic          # or "openai" for any OpenAI-compatible endpoint
AI_API_KEY=sk-...
AI_MODEL=claude-sonnet-4-6     # or e.g. gpt-4o-mini
AI_BASE_URL=                   # only needed for a custom OpenAI-compatible endpoint
```

The AI is never given write access: it only receives pre-computed JSON facts to narrate, or
classifies a question into one of a small fixed set of read-only query intents that the
server then executes with normal, permission-scoped MongoDB queries.

## 16. Testing

```bash
cd server
npm test
```

Runs `node --test tests/api.test.js`, an integration suite (against `MONGO_URI`, defaulting
to `mongodb://127.0.0.1:27017/smart_khata_ai_test`) covering: admin login (success/failure),
customer login, unauthorized access, customer data isolation (a customer cannot read another
customer's profile or transactions even by ID), adding udhaar and its effect on the balance,
recording a payment and the resulting balance math, rejecting a payment that exceeds the
balance, rejecting a zero amount, and duplicate-phone rejection. All 10 tests pass against
both FerretDB (used during development) and standard MongoDB.

## 17. Production deployment guidance

- Set `NODE_ENV=production`, a strong random `JWT_SECRET` (the app refuses to boot in
  production with a short or placeholder-looking secret), and a production `MONGO_URI`
  (Atlas or a managed MongoDB with a replica set).
- Put the API behind a reverse proxy (Nginx/Caddy) or a platform (Render, Railway, Fly.io,
  EC2 + PM2) with TLS termination; the app already sets `trust proxy`.
- Build the frontend (`npm run build` in `client/`) and serve the static `dist/` folder from
  a CDN or static host (Vercel, Netlify, S3+CloudFront), pointing `VITE_API_URL` at your
  deployed API's public URL.
- For true multi-instance horizontal scaling, replace the in-process `utils/lock.js` mutex
  with MongoDB multi-document transactions (requires a replica set) or a distributed lock
  (e.g. Redis) around payment creation — the single-process lock as shipped is safe for a
  single Node process, which covers the vast majority of small-business deployments.
- Configure a real email/SMS provider for the `forgot-password` flow (currently a safe no-op
  that doesn't leak whether an account exists); wire it into
  `server/controllers/authController.js`.
- Persist `server/uploads` on a durable volume or move to S3-compatible object storage for
  multi-instance deployments.

---

## 18. Final verification checklist

**Authentication** — [x] Admin login · [x] Customer login · [x] JWT · [x] Logout (token
revocation) · [x] Protected routes · [x] Role authorization

**Admin** — [x] Dashboard (live data) · [x] Customer CRUD · [x] Udhaar · [x] Payments ·
[x] Transactions (filters/export) · [x] Reminders (with cooldown) · [x] Reports (CSV/Excel/PDF)
· [x] AI page (rules-based + optional LLM) · [x] Settings

**Customer** — [x] Dashboard · [x] Own balance · [x] Own transactions · [x] Own payments ·
[x] Notifications · [x] Statement (view/print/PDF) · [x] Profile

**Security** — [x] Passwords hashed (bcrypt) · [x] Customer data isolated (server-enforced,
tested) · [x] Admin routes protected · [x] Zod validation on every route · [x] Secrets via
`.env`, never in source or in the frontend bundle

**UI** — [x] Desktop / tablet / mobile responsive (collapsible sidebar, responsive tables) ·
[x] Loading skeletons · [x] Empty states · [x] Error states with retry · [x] Toast
notifications · [x] Confirmation dialogs for destructive actions

**Data** — [x] MongoDB connection (works with local Mongo, Atlas, Docker Mongo, or any
MongoDB-wire-compatible server) · [x] Seed script (idempotent, clearly demo-labeled) ·
[x] Balance calculations verified by automated tests · [x] Payment validation (amount > 0,
cannot exceed balance) verified by automated tests
