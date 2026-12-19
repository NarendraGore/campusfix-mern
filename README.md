# CampusFix — Hostel & Campus Maintenance Tracker

CampusFix is a full-stack **MERN** application for reporting and resolving hostel/campus maintenance issues. Residents create tickets for electrical, plumbing, internet, carpentry, cleaning, or other problems. Admins see every ticket, assign staff, and move tickets through a controlled workflow until the issue is closed.

Built for the **Frigga Cloud Software Developer Intern** assessment.

## Live demo

| Item | Link |
|---|---|
| Frontend (Vercel) | https://campusfix-gray-phi.vercel.app |
| API (Render) | https://campusfix-api-inml.onrender.com/api |
| API health check | https://campusfix-api-inml.onrender.com/api/health |
| GitHub repository | https://github.com/NarendraGore/campusfix-mern |

> The API runs on Render's free tier and spins down when idle; the first request after a pause can take 30–60 seconds.

### Demo accounts

The seed script creates these accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campusfix.dev` | `Admin@1234` |
| Resident | `resident@campusfix.dev` | `Resident@1234` |
| Resident | `resident2@campusfix.dev` | `Resident@1234` |

> These are demo credentials for the assessment database only. Never use them in a real deployment.

## Screenshots

These files are kept in `docs/screenshots/` and captured from the running app before submission.

| Screen | File |
|---|---|
| Login (with demo-fill buttons) | `docs/screenshots/login.png` |
| Admin dashboard | `docs/screenshots/dashboard-admin.png` |
| Ticket list with search and filters | `docs/screenshots/tickets-list.png` |
| Ticket detail with status controls and comments | `docs/screenshots/ticket-detail.png` |
| New ticket form | `docs/screenshots/new-ticket.png` |
| Mobile layout (375 px) | `docs/screenshots/mobile.png` |
| Code0 Activity 1 — plan and API contract review | `docs/screenshots/code0-activity.png` |
| Code0 Activity 2 — schema and validation review | `docs/screenshots/code0-activity-2.png` |
| Code0 Activity 3 — auth and RBAC security review | `docs/screenshots/code0-activity-3.png` |
| Code0 Activity 4 — React hooks lint debugging | `docs/screenshots/code0-activity-4.png` |
| Code0 Activity 5 — test gap review | `docs/screenshots/code0-activity-5.png` |

![Admin dashboard](docs/screenshots/dashboard-admin.png)

![Ticket detail](docs/screenshots/ticket-detail.png)

## Features

### Resident

- Register and log in with JWT authentication.
- Report a maintenance issue with title, description, category, priority, hostel block, and room number.
- See only their own tickets.
- Search and filter their tickets by status, category, and priority.
- Open a ticket to read its description and comment thread.
- Confirm a fix (`Resolved → Closed`) or reopen an issue (`Resolved → In Progress`).

### Admin

- Log in with an admin account created by the seed script.
- See every ticket across campus with the same search, filters, and pagination.
- View campus-wide dashboard statistics: totals by status, category, priority, unassigned open tickets, and recent tickets.
- Assign or clear a staff member on a ticket.
- Move tickets through the workflow: `Open → In Progress → Resolved`, and reopen `Closed → Open`.
- Comment on any ticket.

### Platform

- Role-based access control enforced on the server, not just hidden in the UI.
- Controlled status state machine with explicit allowed transitions.
- Request validation with Zod and database validation with Mongoose.
- Centralized JSON error envelope and consistent HTTP status codes.
- Helmet, CORS allow-list, JSON body limit, and rate limiting.
- Responsive React UI with loading, error, empty, and success states.
- Automated backend integration tests and frontend component tests.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Axios, Tailwind CSS 4, lucide-react, react-hot-toast |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose 9 |
| Auth | JWT (`jsonwebtoken`), bcryptjs |
| Validation | Zod 4, Mongoose validators |
| Testing | Vitest, Supertest, mongodb-memory-server, React Testing Library, jsdom |
| Tooling | ESLint, Prettier, npm workspaces, GitHub Actions |
| Deployment | Render (API), Vercel or Netlify (client), MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
    B[Browser] --> R["React SPA<br/>Vite + Tailwind"]
    R -->|"Axios JSON + Bearer JWT"| E[Express API]
    subgraph API[Express API]
      MW["helmet · cors · rate limit · JSON"] --> RT[Routes]
      RT --> AU["auth · role · validation"]
      AU --> C[Controllers]
      C --> S[Services]
      S --> M[Mongoose models]
    end
    M --> DB[(MongoDB Atlas)]
```

**Layering**

- **Routes** declare paths and middleware only.
- **Controllers** translate HTTP requests to service calls and shape responses.
- **Services** contain business rules and throw `ApiError`; they never touch `req`/`res`.
- **Models** define schema, indexes, and data-level validation.
- `app.js` builds the Express app without listening, so Supertest can import it directly. `server.js` connects to MongoDB and starts the HTTP server.

**Status workflow**

```text
Open ──(admin)──> In Progress ──(admin)──> Resolved ──(owner/admin)──> Closed
                                             │                          │
                                             └──(owner/admin)──> In Progress
                                                                        │
                                                          (admin)───────┘
                                                              Open
```

| Transition | Who can do it |
|---|---|
| `Open → In Progress` | Admin |
| `In Progress → Resolved` | Admin |
| `Resolved → Closed` | Ticket owner or admin |
| `Resolved → In Progress` | Ticket owner or admin |
| `Closed → Open` | Admin |

All other transitions return `400`; a resident attempting an admin-only transition gets `403`.

## Project structure

```text
campusfix-mern/
├── .github/workflows/ci.yml
├── client/
│   ├── src/
│   │   ├── api/            # Axios instance and endpoint functions
│   │   ├── components/     # UI primitives, layout, route guards
│   │   ├── context/        # auth context and provider
│   │   ├── hooks/          # useAuth, useTickets, useDebounce
│   │   ├── pages/          # dashboard, tickets, detail, auth pages
│   │   ├── test/           # Vitest setup and render helpers
│   │   └── utils/          # constants, validators, formatting
│   ├── vercel.json         # SPA rewrite for Vercel
│   └── public/_redirects   # SPA rewrite for Netlify
├── server/
│   ├── src/
│   │   ├── config/         # env validation + MongoDB connection
│   │   ├── controllers/    # HTTP layer
│   │   ├── middleware/     # auth, roles, validation, errors
│   │   ├── models/         # User, Ticket, Comment
│   │   ├── routes/         # API routes
│   │   ├── scripts/        # seed script
│   │   ├── services/       # business logic and status machine
│   │   ├── validators/     # Zod schemas
│   │   └── utils/          # ApiError, constants, helpers
│   └── tests/              # integration + unit tests
├── docs/
│   ├── PLAN.md             # implementation plan
│   ├── TESTING.md          # test strategy and manual QA
│   ├── WALKTHROUGH.md      # file-by-file explanation
│   ├── code0-log.md        # real Code0 sessions
│   └── screenshots/        # demo screenshots
└── package.json            # npm workspaces and root scripts
```

## Getting started

### Prerequisites

- Node.js 20 or newer (built and tested on Node 26)
- npm 10 or newer
- A MongoDB Atlas cluster (free M0 is enough) or a local MongoDB instance

### 1. Clone and install

```bash
git clone https://github.com/NarendraGore/campusfix-mern.git
cd campusfix-mern
npm install
```

`npm install` installs both workspaces because the root `package.json` declares `client` and `server`.

### 2. Configure the server

Copy the example file:

```bash
# Windows PowerShell
Copy-Item server/.env.example server/.env

# macOS/Linux
cp server/.env.example server/.env
```

Fill in `server/.env`:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/campusfix?retryWrites=true&w=majority
JWT_SECRET=<a random string of at least 32 characters>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

In MongoDB Atlas, add your current IP under **Network Access**. For a short assessment demo you can use `0.0.0.0/0`, but restrict it again afterwards.

### 3. Configure the client

```bash
# Windows PowerShell
Copy-Item client/.env.example client/.env

# macOS/Linux
cp client/.env.example client/.env
```

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Seed demo data

```bash
npm run seed
```

This **deletes existing users, tickets, and comments** in the target database and recreates the demo accounts and sample tickets. It refuses to run in production unless `ALLOW_PRODUCTION_SEED=true` is set.

### 5. Run locally

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/health

Or run each workspace separately:

```bash
npm run dev -w server
npm run dev -w client
```

## API reference

All endpoints are prefixed with `/api`. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | API + database health |
| `POST` | `/auth/register` | Public | Create a resident account |
| `POST` | `/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/auth/me` | Authenticated | Current user |
| `GET` | `/tickets` | Authenticated | List tickets (resident: own; admin: all) |
| `POST` | `/tickets` | Authenticated | Create a ticket |
| `GET` | `/tickets/:id` | Owner or admin | Ticket + comments |
| `PATCH` | `/tickets/:id/status` | Transition-dependent | Change status |
| `PATCH` | `/tickets/:id/assign` | Admin | Assign or clear staff |
| `POST` | `/tickets/:id/comments` | Owner or admin | Add a comment |
| `GET` | `/dashboard/stats` | Authenticated | Scoped dashboard statistics |

**List query parameters:** `status`, `category`, `priority`, `q` (title/description search), `page` (default 1), `limit` (default 10, max 50).

**Success envelope**

```json
{ "success": true, "data": {}, "meta": {} }
```

**Error envelope**

```json
{ "success": false, "message": "Validation failed", "errors": { "title": "Title is required" } }
```

### Data model

**User**

| Field | Type | Notes |
|---|---|---|
| `name` | String | 2–50 characters |
| `email` | String | unique, lowercase, trimmed |
| `passwordHash` | String | bcrypt hash, `select: false` |
| `role` | String | `resident` or `admin`; registration always creates `resident` |

**Ticket**

| Field | Type | Notes |
|---|---|---|
| `title` | String | 5–100 characters |
| `description` | String | 10–1000 characters |
| `category` | String | Electrical, Plumbing, Carpentry, Internet, Cleaning, Other |
| `priority` | String | Low, Medium, High (default Medium) |
| `hostelBlock` | String | 2–30 characters |
| `roomNumber` | String | 1–10 characters |
| `status` | String | Open, In Progress, Resolved, Closed |
| `createdBy` | ObjectId | User reference |
| `assignedTo` | String / null | Staff name |
| `resolvedAt` | Date / null | Set when resolved, cleared on reopen |

**Comment**

| Field | Type | Notes |
|---|---|---|
| `ticket` | ObjectId | Ticket reference |
| `author` | ObjectId | User reference |
| `message` | String | 1–500 characters |

Indexes: `Ticket(status, createdAt)`, `Ticket(createdBy, createdAt)`, `Ticket(category)`, `Comment(ticket, createdAt)`, unique `User(email)`.

## Testing

```bash
npm run lint
npm test
npm run build
```

- **Backend:** Vitest + Supertest + mongodb-memory-server. Covers auth, tickets, filters/search/pagination, every status transition, assignment, comments, dashboard stats, and error handling.
- **Frontend:** Vitest + React Testing Library + jsdom. Covers auth forms, route guards, badges, ticket card, ticket list states, new-ticket validation, status controls, and ticket detail actions.
- **Manual QA:** see [`docs/TESTING.md`](docs/TESTING.md).

Latest local results are recorded in `docs/TESTING.md`.

### Running backend tests without an in-memory MongoDB

If `mongodb-memory-server` cannot start on your machine, create a separate Atlas database named `campusfix_test` and add to `server/.env`:

```env
TEST_MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/campusfix_test?retryWrites=true&w=majority
```

The helper refuses any database name other than `campusfix_test`.

## Deployment

### API on Render

1. Create a **Web Service** from the GitHub repository.
2. Root directory: `server`.
3. Build command: `npm install`.
4. Start command: `npm start`.
5. Add environment variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<Atlas connection string for campusfix>`
   - `JWT_SECRET=<32+ character secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
6. Deploy and verify `https://<api>.onrender.com/api/health`.
7. Seed the demo database once (from your machine, with `NODE_ENV=production` and `ALLOW_PRODUCTION_SEED=true` for that command only):
   ```bash
   ALLOW_PRODUCTION_SEED=true npm run seed
   ```

> On Windows PowerShell use `$env:ALLOW_PRODUCTION_SEED='true'; npm run seed` and clear it afterwards.

### Client on Vercel

1. Import the same repository.
2. Root directory: `client`.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Environment variable: `VITE_API_URL=https://<api>.onrender.com/api`.
7. Deploy. `client/vercel.json` rewrites all routes to `index.html` so deep links work.
8. Add the final Vercel URL to `CLIENT_URL` on Render and redeploy the API.

Netlify works too: use `client` as the base directory, `npm run build`, publish `dist`; `client/public/_redirects` handles SPA routing.

## AI development experience with Code0

Code0 (VS Code extension `frigga.code0`) was used as a **review and debugging assistant**, not as an autopilot. Every session followed the same pattern:

1. Give Code0 specific files and a concrete question.
2. Ask for findings/explanations before code.
3. Compare each suggestion with the actual repository and the assessment requirements.
4. Accept, change, or reject it.
5. Prove the result with a command, test, or manual check.
6. Record the session in [`docs/code0-log.md`](docs/code0-log.md).

Code0 was configured with the free **OpenRouter** provider. The raw log records the date, prompt, output summary, independent verification, decision, and outcome for each session.

### Code0 activities

| # | Activity | What Code0 was asked | How the result was verified / outcome |
|---|---|---|---|
| 1 | Plan and API contract review | Review the planned data model, status transitions, and endpoints for edge cases, security gaps, and over-engineering | Compared claims with `docs/PLAN.md` and the real code; most claims were stale or incorrect, so no plan or code change was made — lint, build, and tests still passed |
| 2 | Schema and validation review | Review Mongoose models, indexes, and Zod schemas | Verified each finding; accepted one maintainability fix (`TICKET_STATUSES = Object.values(TICKET_STATUS)`, commit `df84c22`); rejected others as already handled or premature; lint and tests passed |
| 3 | Auth and RBAC security review | Look for token, ownership, and role-escalation bypasses | Checked forced resident role, ownership checks, admin-only transitions, forged/expired/deleted-user tokens, mass assignment, and `passwordHash` exposure against code and tests; no code change was needed |
| 4 | Debugging a real bug | Diagnose the React 19 `react-hooks/set-state-in-effect` lint failure and explain idiomatic data-fetching patterns | Compared the explanation with the hooks and pages; two pattern descriptions did not match the real code, so no code change was made; client lint stayed green with the rule enabled and frontend tests passed |
| 5 | Test generation and gap review | Propose missing high-value edge cases for the backend and frontend suites | Checked all 51 suggestions against the real suites; added 19 tests (8 backend, 11 frontend), rejected already-covered or incorrect items, fixed a clear-filters search bug exposed by the new test, and ran a mutation check; 57 backend and 36 frontend tests pass |

Detailed prompts, outputs, verification notes, decisions, and commit references are in [`docs/code0-log.md`](docs/code0-log.md).

## Design trade-offs

- **JWT in `localStorage`** keeps the SPA/API separation simple. A production system should prefer httpOnly cookies with CSRF protection.
- **Free-text staff assignment** avoids building a staff directory that the assessment does not require. A real system would model staff users and notifications.
- **Explicit transition table** is easy to test and explain. Adding a status requires a code change by design.
- **URL-based filters** make views shareable and refresh-safe, at the cost of a little extra state management.
- **No optimistic UI** for status changes: the app waits for the server, then refreshes, so the UI never shows a state the backend rejected.

## Known limitations

- Staff are names, not user accounts; there is no staff login or assignment notification.
- No file/image attachments.
- No email verification or password reset.
- Status changes are not stored as a separate audit-event collection; comments provide the visible timeline.
- Concurrent status changes are validated against the status read at request time, but there is no version-based optimistic lock.
- The demo seed script intentionally wipes the target database.

## Future improvements

- Staff accounts and assignment notifications.
- Image attachments for maintenance issues.
- Ticket event history (`TicketEvent`) for a full audit trail.
- Email verification and password reset.
- Cursor pagination and compound indexes for large datasets.
- Playwright end-to-end smoke test in CI.
- Refresh-token rotation and httpOnly cookie sessions.

## Documentation

- [Implementation plan](docs/PLAN.md)
- [Testing guide](docs/TESTING.md)
- [Code walkthrough](docs/WALKTHROUGH.md)
- [Code0 development log](docs/code0-log.md)

## Author

**Narendra Gore**

- GitHub: https://github.com/NarendraGore
