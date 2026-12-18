# CampusFix — MERN Assessment Implementation Plan

> **Project:** CampusFix — Hostel & Campus Maintenance Request Tracker
> **Stack:** MongoDB · Express.js · React.js · Node.js
> **Suggested repo name:** `campusfix-mern`
> **Status:** Planning complete — ready for implementation
> **Last updated:** 2026-12-18

---

## 0. How to use this plan

- Build **MVP features only** first. Stretch features start only after the MVP passes the Day 3 gate.
- Every phase ends with a **commit** and an **exit criterion** (section 18).
- Keep `docs/code0-log.md` updated **while you work** so the README's Code0 section is based on real sessions.
- Anything Code0 suggests must be **read, tested, and explainable** before it is committed.

### Rubric alignment at a glance

| Rubric area | Weight | How this plan targets it |
|---|---|---|
| Technical skills & implementation | 25% | JWT auth, RBAC, ticket state machine, comments, search/filter/pagination, dashboard stats, deployed full stack |
| Code quality & maintainability | 20% | Layered backend (routes → controllers → services → models), small React components, constants, ESLint/Prettier |
| Problem-solving | 15% | Clear problem statement, workflow rules, trade-offs, edge cases, documented limitations |
| AI tool usage (Code0) | 15% | 5 real Code0 activities with prompts, outputs, independent verification, and outcomes |
| Functionality & testing | 10% | ~35 backend integration tests, ~8–10 frontend tests, manual QA checklist, live demo |
| GitHub & documentation | 10% | Public repo, meaningful commit history, README with screenshots, `.env.example`, CI |
| Independent understanding | 5% | Interview prep section, demo script, rule that all code must be explainable |

---

## 0.1 End-to-End Execution Steps (Start → Submission)

This is the linear checklist to follow from an empty machine to a submitted assessment. Each step names its **output** and **verification**. Phases A–G align with the hour-by-hour schedule in section 18.

### Phase A — Setup and planning (Day 1, first ~1.5h)

1. **Install local tools.** Install Node.js 20 LTS, Git, and VS Code (≥ 1.90). Create free accounts on GitHub, MongoDB Atlas, Render (or Railway), and Vercel (or Netlify). Optionally install Thunder Client/Postman for API checks.
   - *Verify:* `node -v` (v20+), `npm -v`, `git --version` work in a new terminal.
2. **Install and connect Code0 (CodeZero).** Install `frigga.code0` from the marketplace, sign in with your Frigga account/org, connect OpenRouter (free) or a supported CLI agent. Open Code0 chat and ask a test question.
   - *Verify:* a chat response appears; you know how to open Chat, Tasks/Plans, and the Git Tree.
   - *Create:* `docs/code0-log.md` (raw log, section 17.2 template).
3. **Create the GitHub repository.** Create a **public** repo `campusfix-mern` with a short description, clone it locally, and open the folder in VS Code.
   - *Verify:* `git status` works and `origin` points to your GitHub repo.
4. **Initialize the monorepo.** Create root `package.json` (workspaces `client`, `server`, scripts from section 13.2), scaffold `client` with Vite + React, create `server` with Express, install all dependencies from root.
   - *Verify:* `npm install` at root installs both workspaces without errors.
5. **Add repo hygiene and config files.** Add `.gitignore` (includes `.env`, `node_modules`, `dist`), `.prettierrc`, ESLint configs, `server/.env.example`, `client/.env.example`, and this plan at `docs/PLAN.md`. Make the initial commit and push.
   - *Verify:* `git status` is clean; `.env.example` files are tracked but no real `.env`.
6. **Refine the plan with Code0 (Activity 1).** Ask Code0 to review the data model, status table, and endpoint list from this plan. Accept/reject suggestions explicitly, record the session in `docs/code0-log.md`, and update `docs/PLAN.md` if needed. Commit.
   - *Verify:* every accepted change is reflected in the plan and log has prompt + verification notes.
7. **Create MongoDB Atlas and local env files.** Create an M0 cluster, a `campusfix` database, a DB user with read/write, and configure Network Access for your current IP. Copy `server/.env.example` → `server/.env` and `client/.env.example` → `client/.env`; paste the Atlas URI and generate `JWT_SECRET`.
   - *Verify:* both `.env` files exist locally and are ignored by Git.
8. **Commit and push the scaffold.** Commit `chore: initialize monorepo and project configuration` and push.

### Phase B — Backend API (Day 1, ~5h)

9. **Backend foundation.** Create `config/env.js` (Zod-validated env), `config/db.js` (Mongoose connect), `utils/ApiError.js`, `utils/asyncHandler.js`, `utils/escapeRegex.js`.
   - *Verify:* server fails fast with a clear message when a required env var is missing.
10. **App, server, health route, first deploy.** Build `app.js` (helmet, cors, JSON limit, routes, notFound, error handler) and `server.js` (config → DB connect → listen). Add `GET /api/health`. Run locally, then deploy the API skeleton to Render with env vars and health check `/api/health`.
    - *Verify:* `http://localhost:5000/api/health` and `https://<api-host>/api/health` return 200 with `db: "connected"`.
11. **Models.** Implement `User`, `Ticket`, `Comment` with the fields, enums, defaults, indexes, and `toJSON` transforms from section 8. Commit.
    - *Verify:* a quick Node script or seed attempt can create documents; `passwordHash` never appears in JSON.
12. **Validation layer.** Add Zod schemas (`auth`, `ticket`, `comment`, `common` query/param rules) and the `validate` middleware. Commit.
    - *Verify:* invalid payloads return the standard 400 error envelope with field errors.
13. **Error handling.** Implement `notFound` and centralized `errorHandler` with the full mapping table (section 10.2). Commit.
    - *Verify:* unknown route → JSON 404; malformed JSON → 400; no stack trace in responses.
14. **Authentication (supports Activity 3).** Implement auth service/controller/routes: register (bcrypt hash, role forced `resident`), login (generic 401), `/auth/me`; implement `auth` (JWT verify + reload user) and `authorize/requireRole` middleware. Commit.
    - *Verify with curl/Thunder Client:* register, duplicate email → 409, login, bad password → 401, `/me` with/without token. Response never contains `passwordHash`.
15. **Ticket read/create and status service.** Implement pure `ticketStatus.service.js`, then ticket create/list/detail: role-scoped listing, filters, escaped search, pagination validation, owner/admin access. Commit.
    - *Verify manually:* resident creates ticket (gets `Open`, own `createdBy`); resident list shows only own tickets; admin sees all; invalid query → 400.
16. **Ticket mutations and dashboard.** Implement `PATCH /:id/status` (using the transition service + `resolvedAt` side effects), `PATCH /:id/assign` (admin only, not on Closed), `POST /:id/comments`, and `GET /dashboard/stats`. Commit.
    - *Verify manually:* full lifecycle with admin/resident accounts and both invalid-transition (400) and wrong-role (403) cases.
17. **Seed script.** Implement `server/src/scripts/seed.js` (safety checks, hashed passwords, 3 users, 12 tickets, comments). Run `npm run seed`.
    - *Verify:* demo accounts log in; 12 tickets across statuses/categories/priorities exist. Commit.

### Phase C — Backend tests (Day 2, first ~2.5h)

18. **Test infrastructure.** Configure `vitest.config.js` (test env vars set in config, not inline shell), add `mongodb-memory-server`, `supertest`, helpers `tests/helpers/db.js` (start/connect/clear/stop) and `tests/helpers/factories.js` (create user + token, create ticket).
    - *Verify:* one trivial test passes via `npm test -w server`.
19. **Write and run backend suites.** Add tests for auth, tickets, status matrix, assignment, comments, dashboard, and error handling (section 12.1). Fix every real bug found; record bug/debug + test-review sessions as Code0 Activities 4–5. Commit.
    - *Verify:* `npm test -w server` is fully green; tests assert response bodies **and** DB state.
### Phase D — Frontend (Day 2, ~5.5h)

20. **Frontend foundation.** Build `api/axios.js` (baseURL, token interceptor, 401 handling excluding auth routes), API modules, `utils/constants.js` and `formatDate.js`, `AuthContext` (restore session via `/auth/me`), `ProtectedRoute`, `PublicRoute`, and route setup in `App.jsx`. Commit.
    - *Verify:* unauthenticated visit to `/` redirects to `/login`; login stores token and reaches the app shell.
21. **UI primitives, layout, auth pages.** Build `Button`, `Input`, `Select`, `Textarea`, `Badge`, `Spinner`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `Navbar`/`AppLayout`; build and wire `LoginPage` and `RegisterPage` with inline validation and loading states. Commit.
    - *Verify:* register → auto-login → dashboard placeholder; logout clears session; wrong password shows the API error.
22. **Dashboard.** Build stat cards, category breakdown bars, recent tickets, and skeletons using `GET /dashboard/stats`. Commit.
    - *Verify:* resident and admin see different scopes; empty account shows zeros without crashing.
23. **Tickets list.** Build filters (debounced search, status/category/priority selects, Clear), cards/table, pagination, empty/error/loading states; store filters in URL search params. Commit.
    - *Verify:* changing filters updates the URL; refresh preserves filters; resident sees only own tickets.
24. **New ticket page.** Build the form with client validation, API field-error mapping, loading state, cancel, success toast + redirect to detail. Commit.
    - *Verify:* invalid input blocked client-side; server validation error displayed; created ticket appears as `Open`.
25. **Ticket detail page.** Build header/meta/description, comments thread + composer, admin panel (assignment + only allowed next-status buttons), resident actions on `Resolved` tickets (Confirm Fix / Reopen Issue) with confirmation dialogs, and refetch after each mutation. Commit.
    - *Verify:* complete lifecycle works end-to-end in browser for both roles; unavailable actions are hidden **and** rejected by API.
26. **UX polish and local integration pass.** Check all views for loading/error/empty/success states, responsive behavior at 375px, keyboard/accessibility basics, and consistent date formatting. Walk the full manual flows (section 12.3 locally) and fix bugs. Commit.

### Phase E — Frontend tests, quality, and CI (Day 3, ~1.75h)

27. **Frontend tests.** Configure Vitest + jsdom + React Testing Library + jest-dom setup; write the 8–10 tests from section 12.2 with mocked API modules. Run `npm test` at root. Commit.
    - *Verify:* both workspaces' tests pass in one root command.
28. **Lint, format, CI.** Fix all ESLint/Prettier issues, remove debug logs/dead code, add `.github/workflows/ci.yml` (install → lint → test → build). Push and confirm the workflow is green on GitHub. Commit.
29. **Manual QA checklist.** Run every item in section 12.3 against local running apps; write results and test summary into `docs/TESTING.md`. Fix any blocker bugs before deploying.

### Phase F — Production deployment (Day 3, ~1.5h)

30. **Prepare production data.** Confirm Atlas production database, run the seed script against the production `MONGO_URI` (with `ALLOW_PRODUCTION_SEED=true` if `NODE_ENV=production`; or run locally with the Atlas URI in `server/.env`). Never seed unknown data stores.
    - *Verify:* Atlas shows seeded users/tickets; passwords are hashed.
31. **Deploy API.** Create the Render web service from `server/` (build `npm install`, start `npm start`, health check `/api/health`). Set env vars: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (temporary/final frontend URL). Deploy and verify health.
32. **Deploy client and link CORS.** Create the Vercel project from `client/` with `VITE_API_URL=https://<api-host>/api` and SPA rewrite (`vercel.json` rewrite all to `/index.html`). Set Render `CLIENT_URL` to the final Vercel origin, redeploy API, and open the live site in incognito.
    - *Verify:* login/register succeed from the live frontend; no CORS or mixed-content errors; browser Network tab shows requests to the live API.
33. **Live smoke test and screenshots.** On the deployed app: complete resident flow (create → comment), admin flow (assign → In Progress → Resolved), resident close, admin reopen; refresh `/tickets/<id>` directly; check mobile width. Capture screenshots/GIF into `docs/screenshots/`.
    - *Verify:* post-deploy checklist in section 14 is fully checked; screenshots are from the live app.

### Phase G — Documentation, final verification, submission (Day 3, ~3h)

34. **Finish supporting docs.** Complete `docs/TESTING.md` (how to run, coverage summary, manual QA results, known gaps) and finalize `docs/code0-log.md` with dates, prompts, verification, outcomes, commit hashes, and screenshot paths for 3–5 activities.
35. **Write the final README.** Fill the section 19 outline: problem, live links, demo credentials table, features/workflows, tech stack, architecture + diagram, setup, run/test commands, API reference, screenshots, **AI development experience with Code0 (3–5 activities)**, design trade-offs, known limitations, future work. Read it once as if you are the evaluator.
36. **Fresh-clone verification.** Clone the public repo into a temp folder; follow only the README (install → env → seed → dev → tests → build). Fix any step, env var, or command that fails, then commit and push.
    - *Verify:* a new clone works without looking at your local files; `npm test` and `npm run build` pass.
37. **Final audit.**
    - [ ] `git status` clean; latest commit pushed; CI green.
    - [ ] Repo is public; README renders with images/links; About/description set.
    - [ ] Secret scan: no `.env`, keys, or connection strings in current files or history.
    - [ ] Live frontend, live `/api/health`, demo admin + resident logins work in an incognito window.
    - [ ] Screenshots match the live UI; limitations are honest; `.env.example` files accurate.
38. **Demo rehearsal.** Optionally record a 2–3 minute walkthrough video and link it in the README. Rehearse the 5-minute live demo script and answer the section 22 interview questions aloud, including the live-modification drills.
39. **Submit.** Send the email with: public GitHub repo link, live frontend link, live API health link, demo credentials, 2–3 sentence summary, note about free-tier cold start, and any demo video link. Submit with buffer before the 72-hour deadline; keep the repo available and monitored afterward.

### Quick local command sequence (reference)

```bash
# from repo root after .env files exist
npm install
npm run seed          # local Atlas DB
npm run dev           # API :5000 + client :5173
npm test              # server tests, then client tests
npm run lint
npm run build         # production client build
```

### Phase gates (do not skip ahead)

| Gate | Must be true before continuing |
|---|---|
| G1 (end of Phase A) | Repo pushed, plan reviewed with Code0, Atlas URI working, env files ignored |
| G2 (end of Phase B) | Every endpoint manually verified; local seed produces demo data; live API health works |
| G3 (end of Phase C) | Backend tests green with DB-state assertions |
| G4 (end of Phase D) | Both workflows complete locally in the browser with all UI states handled |
| G5 (end of Phase E) | All tests, lint, and CI green; manual QA recorded |
| G6 (end of Phase F) | Live app completes both workflows; deep links and mobile verified |
| G7 (submission) | Fresh clone works; README/Code0 log complete; secret scan clean; links verified incognito |

---

## 1. Project summary


**Name:** CampusFix
**One-liner:** A full-stack MERN app where hostel/campus residents report maintenance issues and administrators assign, track, and resolve them with complete status visibility.

**Problem:** Maintenance complaints in hostels/campuses are reported verbally, on paper, or in chat groups. Requests get lost, residents cannot see progress, staff accountability is unclear, and management has no reliable data on recurring issues.

**Solution:** A role-based ticket tracker with a controlled status lifecycle, comments, assignment, filtering, and a dashboard.

**Non-goals (explicitly out of scope for MVP):** payments, real-time chat, image uploads, email notifications, multi-campus tenancy, native mobile apps, technician accounts.

---

## 2. Goals and success criteria

**Goals**
1. Deliver a functional, deployed MERN application that solves a practical problem.
2. Demonstrate clean architecture, validation, error handling, and testing.
3. Show genuine, well-documented AI-assisted development with Code0.
4. Ensure the candidate can explain and modify every part of the code.

**Success criteria (all must be true at submission)**
- Both resident and admin workflows work end-to-end on the **live deployed** URL.
- `npm test` passes for backend and frontend; CI is green.
- A fresh clone runs locally by following only the README.
- README covers all 9 required items, with real screenshots.
- 3–5 real Code0 activities are documented with verification evidence.
- No secrets, no `.env`, no `node_modules` in the repo.
- A 5-minute live demo can be given without reading code comments.

---

## 3. Roles and permission matrix

| Action | Resident | Admin |
|---|---|---|
| Register / login | ✅ (registered as `resident`) | ✅ (seeded only) |
| View dashboard stats | Own tickets only | All tickets |
| List tickets | Own tickets only | All tickets |
| Create ticket | ✅ | ✅ |
| View ticket detail + comments | Own tickets only | All tickets |
| Comment on ticket | Own tickets only | All tickets |
| Change status | Only `Resolved → Closed` and `Resolved → In Progress` on own tickets | All transitions in the transition table |
| Assign a staff member (`assignedTo`) | ❌ | ✅ |
| Reopen a closed ticket | ❌ | ✅ |
| Delete tickets / manage users | ❌ | ❌ (not in MVP) |

Admin accounts are created **only by the seed script**. Public registration always creates a `resident`.

---

## 4. Feature list

### 4.1 MVP (must ship)

| ID | Feature | Details |
|---|---|---|
| F1 | Auth & session | Register, login, `/auth/me`, logout, JWT (7-day expiry), bcrypt password hashing |
| F2 | Role-based access | `resident` vs `admin` enforced on backend; ownership checks on tickets/comments |
| F3 | Ticket creation | Title, description, category, priority, hostel block, room number; server + client validation |
| F4 | Ticket listing | Role-scoped, filters (`status`, `category`, `priority`), search `q`, pagination, newest first |
| F5 | Ticket detail | Full ticket + populated author + comments thread |
| F6 | Status workflow | Enforced transition table with role rules and `resolvedAt` timestamps |
| F7 | Assignment | Admin can set/change/clear `assignedTo` (staff member name) |
| F8 | Comments | Owner or admin can add comments; shown oldest → newest |
| F9 | Dashboard | Stat cards + breakdowns by status/category/priority + recent tickets |
| F10 | UX quality | Loading, empty, error, success states; toasts; responsive layout; accessible forms |
| F11 | Demo data | Seed script with admin, two residents, ~12 sample tickets, comments |
| F12 | Testing | Backend integration tests, pure transition unit tests, frontend component tests |

### 4.2 Stretch (only if MVP is complete and deployed)

- Status history / audit trail
- Technician role with its own queue
- Image attachments (Multer/Cloudinary)
- Charts on dashboard
- Playwright end-to-end smoke test
- Email notifications
- Password reset

---

## 5. User workflows

### 5.1 Resident workflow
1. Opens app → redirected to `/login` if not authenticated.
2. Registers (`name`, `email`, `password`, `confirmPassword`) or logs in with demo credentials.
3. Lands on **Dashboard** showing own ticket counts and recent tickets.
4. Clicks **New Ticket**, fills the form. Inline validation catches missing/short fields; API field errors are displayed if the server rejects the input.
5. On success, is taken to the **Ticket Detail** page. New ticket appears as `Open`.
6. Adds a comment with extra information (e.g., "water is leaking into the corridor").
7. Later sees status change to `In Progress` then `Resolved`.
8. On a `Resolved` ticket, chooses:
   - **Confirm Fix → Closed**, or
   - **Reopen Issue → In Progress** (dispute).
9. Can filter/search own tickets by status, category, priority, and text.

### 5.2 Admin workflow
1. Logs in with seeded admin account.
2. Dashboard shows campus-wide stats: totals, status/category/priority breakdowns, unassigned open tickets, recent tickets.
3. Opens **Tickets**, filters to `Open` + `High` priority, searches by keyword.
4. Opens a ticket, assigns a staff member name (e.g., "Ramesh – Electrician").
5. Moves status `Open → In Progress`, later `In Progress → Resolved`.
6. Can comment to keep a record.
7. If a resident disputes or a closed ticket recurs, admin can move `Resolved → In Progress` or `Closed → Open`.
8. Invalid transitions are never shown in the UI **and** are rejected by the API.

---

## 6. UI / UX specification

### 6.1 Routes

| Route | Page | Access |
|---|---|---|
| `/login` | LoginPage | Public only (redirect to `/` if logged in) |
| `/register` | RegisterPage | Public only |
| `/` | DashboardPage | Protected |
| `/tickets` | TicketsPage | Protected (filters stored in URL query params) |
| `/tickets/new` | NewTicketPage | Protected |
| `/tickets/:id` | TicketDetailPage | Protected (API enforces ownership) |
| `*` | NotFoundPage | Any |

### 6.2 Design system

- **Font:** Tailwind default sans stack (system UI fonts, no external dependency).
- **Colors:** page background `slate-50`; cards `white` with `slate-200` borders and `rounded-xl shadow-sm`; primary `indigo-600`; text `slate-900` / `slate-600`.
- **Status badges:** `Open` blue, `In Progress` amber, `Resolved` emerald, `Closed` slate.
- **Priority badges:** `High` red, `Medium` amber, `Low` green.
- **Buttons:** primary (indigo fill), secondary (white + border), danger (red) for reopen/close confirmation.
- **Feedback:** `react-hot-toast` for success/error; inline field errors; skeleton/spinner for loading; empty states with a call-to-action; confirmation dialog for close/reopen.
- **Layout:** top navbar (logo, Dashboard, Tickets, “+ New Ticket”, user name + role, Logout). Content in `max-w-6xl mx-auto px-4`. Cards stack on mobile; grid on `md+`.
- **Accessibility:** labels tied to inputs, `aria-invalid` on errors, visible focus rings, semantic buttons/links, status conveyed by text not color alone.

### 6.3 Wireframes

**Dashboard**
```text
+--------------------------------------------------------------------------+
| CampusFix     Dashboard  Tickets  [+ New Ticket]      Rohan (Resident) ▾ |
+--------------------------------------------------------------------------+
| Welcome back, Rohan                                                      |
|                                                                          |
| [ Total 12 ] [ Open 4 ] [ In Progress 3 ] [ Resolved 2 ] [ Closed 3 ]    |
|                                                                          |
| Tickets by Category (bars)            Recent Tickets                     |
| Electrical   ███████ 5                Fix ceiling fan   [Open]   High    |
| Plumbing     ████ 3                   Wifi down         [In Prog]  Medium |
| Internet     ██ 2                     Leaking tap       [Resolved] Low   |
| ...                                    View all tickets ->               |
+--------------------------------------------------------------------------+
```

**Tickets list**
```text
+--------------------------------------------------------------------------+
| My Tickets                                             [+ New Ticket]    |
| [ Search...            ] [Status v] [Category v] [Priority v] [Clear]    |
|                                                                          |
| +----------------------------------------------------------------------+ |
| | Fix ceiling fan in room 204          [Open]  [High]                  | |
| | Block A · Room 204 · Electrical · 12 Jan 2026 · 2 comments           | |
| +----------------------------------------------------------------------+ |
| | Wifi not working                     [In Progress]  [Medium]        | |
| | ...                                                                  | |
|                                                                          |
| Showing 1–10 of 12                         [< Prev]  Page 1 of 2  [Next >]|
+--------------------------------------------------------------------------+
```

**Ticket detail (admin view)**
```text
<- Back to tickets
Fix ceiling fan in room 204                    [In Progress]  [High]
Block A · Room 204 · Electrical · Reported by Rohan Mehta · 12 Jan 2026

Description
The ceiling fan makes a loud noise and does not rotate...

+-- Admin controls --------------------------------------------------------+
| Assigned to: [ Ramesh - Electrician       ] [Save]                       |
| Next status:  [ Mark Resolved ]                                          |
+--------------------------------------------------------------------------+

Comments (2)
Rohan: It stopped working completely after the power cut.
Admin: Electrician assigned, visiting today evening.
[ Add a comment...                                         ] [ Post ]
```

**New ticket / auth pages:** single-column card, labeled inputs, inline errors, loading button state, link to switch between login/register.
---

## 7. Application architecture

### 7.1 High-level architecture

```mermaid
flowchart LR
    B[Browser] --> R["React SPA (Vite + Tailwind)"]
    R -->|"Axios JSON + Bearer JWT"| E[Express API]
    subgraph API[Express API]
      MW[Global middleware: helmet, cors, rate-limit, json] --> RT[Routes]
      RT --> AU[Auth / Role / Validate middleware]
      AU --> C[Controllers]
      C --> S[Services]
      S --> M[Mongoose Models]
    end
    E --> MW
    M --> DB[(MongoDB Atlas)]
```

**Request flow example — `PATCH /api/tickets/:id/status`:**
`route` → `auth` (verify JWT, load user) → `validate` (ObjectId param + body schema) → `ticket.controller` → `ticket.service` (load ticket, access check) → `ticketStatus.service` (transition + role rule) → save → `200 { success, data }`.

**Layering rules**
- **Routes** only declare paths and middleware chains.
- **Controllers** only translate HTTP ↔ service calls (status codes, response envelope); no business logic.
- **Services** contain business rules and throw `ApiError`; they never touch `req`/`res`.
- **Models** define schema, indexes, and data-level validation only.
- `app.js` builds and exports the Express app (no `listen`) so tests can import it. `server.js` loads config, connects DB, then listens.

### 7.2 Repository structure (npm workspaces)

```text
campusfix-mern/
├── .github/workflows/ci.yml
├── client/                       # React + Vite + Tailwind
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx               # Routes
│   │   ├── index.css
│   │   ├── api/
│   │   │   ├── axios.js          # baseURL, interceptors
│   │   │   ├── auth.api.js
│   │   │   ├── tickets.api.js
│   │   │   └── dashboard.api.js
│   │   ├── context/AuthContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   ├── useDebounce.js
│   │   │   └── useTickets.js
│   │   ├── components/
│   │   │   ├── layout/AppLayout.jsx, Navbar.jsx
│   │   │   ├── routing/ProtectedRoute.jsx, PublicRoute.jsx
│   │   │   ├── ui/Button.jsx, Input.jsx, Select.jsx, Textarea.jsx,
│   │   │   │      Badge.jsx, Spinner.jsx, EmptyState.jsx, ErrorState.jsx,
│   │   │   │      Pagination.jsx, ConfirmDialog.jsx
│   │   │   ├── tickets/TicketCard.jsx, TicketFilters.jsx, StatusBadge.jsx,
│   │   │   │      PriorityBadge.jsx, TicketStatusControls.jsx,
│   │   │   │      CommentList.jsx, CommentForm.jsx
│   │   │   └── dashboard/StatCard.jsx, CategoryBreakdown.jsx, RecentTickets.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx, RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx, TicketsPage.jsx, NewTicketPage.jsx
│   │   │   ├── TicketDetailPage.jsx, NotFoundPage.jsx
│   │   │   └── __tests__/        # co-located RTL tests
│   │   └── utils/constants.js, formatDate.js, validators.js
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   ├── eslint.config.js
│   └── package.json
├── server/                       # Node + Express + MongoDB
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/env.js, db.js
│   │   ├── models/User.js, Ticket.js, Comment.js
│   │   ├── validators/auth.validator.js, ticket.validator.js,
│   │   │      comment.validator.js, common.validator.js
│   │   ├── middleware/auth.js, authorize.js, validate.js,
│   │   │      notFound.js, errorHandler.js
│   │   ├── services/auth.service.js, ticket.service.js,
│   │   │      ticketStatus.service.js, comment.service.js,
│   │   │      dashboard.service.js
│   │   ├── controllers/auth.controller.js, ticket.controller.js,
│   │   │      comment.controller.js, dashboard.controller.js
│   │   ├── routes/index.js, auth.routes.js, ticket.routes.js,
│   │   │      dashboard.routes.js
│   │   ├── utils/ApiError.js, asyncHandler.js, escapeRegex.js
│   │   └── scripts/seed.js
│   ├── tests/
│   │   ├── helpers/db.js, factories.js
│   │   ├── auth.test.js, tickets.test.js, status.test.js,
│   │   │   comments.test.js, dashboard.test.js, errors.test.js
│   ├── .env.example
│   ├── vitest.config.js
│   ├── eslint.config.js
│   └── package.json
├── docs/
│   ├── PLAN.md                   # this file
│   ├── TESTING.md                # test strategy + manual QA checklist
│   ├── code0-log.md              # raw record of real Code0 sessions
│   └── screenshots/
├── .gitignore
├── .prettierrc
├── package.json                  # workspaces + root scripts
└── README.md
```

### 7.3 Key design decisions

| Decision | Choice | Rationale / trade-off |
|---|---|---|
| Language | JavaScript (ESM) | Faster to deliver; consistent Node + React; TypeScript listed as future improvement |
| State management | React Context for auth + local state/hooks for data | No Redux needed for this size; avoids over-engineering |
| Auth token storage | `localStorage` + Bearer header | Simple and works well for API + SPA; documented XSS trade-off; httpOnly cookies + CSRF token noted as future work |
| Validation | Zod request schemas + Mongoose schema validators | Two layers; clear 400 field errors; database safety net |
| Comments | Separate `Comment` collection | Scales, easy populate; detail endpoint returns ticket + comments in one request |
| Assignment | `assignedTo` string (staff name) | Keeps MVP to two roles; technician accounts listed as future work |
| Search | Escaped case-insensitive regex on title/description | Predictable for small data; regex metacharacters escaped to prevent errors; Atlas Search noted as future |
| Testing | Vitest + Supertest + `mongodb-memory-server`; Vitest + RTL on client | Fast, real HTTP + DB integration without a running MongoDB; consistent runner across workspaces |
| Frontend build | Vite + Tailwind CSS + Axios + React Router | Modern, minimal config, industry-standard |
| Express version | Express 5 | Async errors auto-forwarded to error handler; `asyncHandler` kept only as fallback utility |

---

## 8. Data model

```mermaid
erDiagram
    USER ||--o{ TICKET : creates
    USER ||--o{ COMMENT : writes
    TICKET ||--o{ COMMENT : has
    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role "resident | admin"
        Date createdAt
        Date updatedAt
    }
    TICKET {
        ObjectId _id PK
        string title
        string description
        string category
        string priority
        string hostelBlock
        string roomNumber
        string status
        ObjectId createdBy FK
        string assignedTo "nullable"
        Date resolvedAt "nullable"
        Date createdAt
        Date updatedAt
    }
    COMMENT {
        ObjectId _id PK
        ObjectId ticket FK
        ObjectId author FK
        string message
        Date createdAt
        Date updatedAt
    }
```

### 8.1 `User`

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, trim, 2–50 chars |
| `email` | String | required, unique, lowercase, trim, valid email, max 254 |
| `passwordHash` | String | required, `select: false`, never returned |
| `role` | String | enum `['resident', 'admin']`, default `'resident'` |
| timestamps | Date | `createdAt`, `updatedAt` |

`schema.set('toJSON', { transform })` removes `passwordHash`, `__v`, and maps `_id` to `id` for clean API responses.

### 8.2 `Ticket`

| Field | Type | Rules |
|---|---|---|
| `title` | String | required, trim, 5–100 chars |
| `description` | String | required, trim, 10–1000 chars |
| `category` | String | enum `['Electrical','Plumbing','Carpentry','Internet','Cleaning','Other']`, required |
| `priority` | String | enum `['Low','Medium','High']`, default `'Medium'` |
| `hostelBlock` | String | required, trim, 2–30 chars (e.g., "A Block") |
| `roomNumber` | String | required, trim, 1–10 chars (e.g., "204A") |
| `status` | String | enum `['Open','In Progress','Resolved','Closed']`, default `'Open'` |
| `createdBy` | ObjectId | ref `User`, required, indexed |
| `assignedTo` | String | trim, 2–50 chars, default `null` |
| `resolvedAt` | Date | default `null` |
| timestamps | Date | `createdAt`, `updatedAt` |

**Indexes:** `{ status: 1, createdAt: -1 }`, `{ createdBy: 1, createdAt: -1 }`, `{ category: 1 }`.

### 8.3 `Comment`

| Field | Type | Rules |
|---|---|---|
| `ticket` | ObjectId | ref `Ticket`, required, indexed |
| `author` | ObjectId | ref `User`, required |
| `message` | String | required, trim, 1–500 chars |
| timestamps | Date | `createdAt`, `updatedAt` |

---

## 9. API specification

**Conventions**
- Base path: `/api`. JSON only. Auth via `Authorization: Bearer <JWT>`.
- Success envelope: `{ "success": true, "data": ... }` (+ `"meta"` for lists).
- Error envelope: `{ "success": false, "message": "...", "errors"?: { "field": "message" } }`.
- IDs are Mongo ObjectIds. Malformed IDs return `400`; missing resources return `404`.
- Dates are ISO-8601 UTC strings.

### 9.1 Endpoint summary

| # | Method | Endpoint | Auth | Access | Success |
|---|---|---|---|---|---|
| 1 | GET | `/api/health` | Public | — | 200 `{ status, db, uptime }`; 503 if DB down |
| 2 | POST | `/api/auth/register` | Public | — | 201 `{ token, user }` |
| 3 | POST | `/api/auth/login` | Public | — | 200 `{ token, user }` |
| 4 | GET | `/api/auth/me` | Bearer | Any user | 200 `{ user }` |
| 5 | GET | `/api/tickets` | Bearer | Scoped by role | 200 list + `meta` |
| 6 | POST | `/api/tickets` | Bearer | Any user | 201 ticket |
| 7 | GET | `/api/tickets/:id` | Bearer | Owner or admin | 200 `{ ticket, comments }` |
| 8 | PATCH | `/api/tickets/:id/status` | Bearer | Transition + role rules | 200 updated ticket |
| 9 | PATCH | `/api/tickets/:id/assign` | Bearer | Admin only | 200 updated ticket |
| 10 | POST | `/api/tickets/:id/comments` | Bearer | Owner or admin | 201 comment |

### 9.2 Endpoint details

**1. `GET /api/health`** — used by Render health check and smoke tests.
`200`: `{ "success": true, "data": { "status": "ok", "db": "connected", "uptime": 123.4 } }`

**2. `POST /api/auth/register`**
Body: `{ "name": "Rohan Mehta", "email": "rohan@example.com", "password": "Passw0rd1" }`
- Unknown fields are stripped; `role` is always set to `resident` regardless of payload.
- `201`: `{ "success": true, "data": { "token": "<jwt>", "user": { "id", "name", "email", "role" } } }`
- `400` validation failed; `409` email already registered.

**3. `POST /api/auth/login`**
Body: `{ "email", "password" }` → `200` same shape as register. Wrong email or password → `401 { "success": false, "message": "Invalid email or password" }` (same message for both; no user enumeration).

**4. `GET /api/auth/me`** → `200 { "success": true, "data": { "user": {...} } }`; missing/invalid/expired token → `401`. Middleware reloads the user from DB, so deleted users are rejected.

**5. `GET /api/tickets`**
Query params (all optional):

| Param | Rule | Default |
|---|---|---|
| `status` | one of the 4 statuses | — |
| `category` | one of the 6 categories | — |
| `priority` | `Low` \| `Medium` \| `High` | — |
| `q` | trim, max 100 chars; escaped case-insensitive regex on `title` or `description` | — |
| `page` | integer ≥ 1 | 1 |
| `limit` | integer 1–50 | 10 |

Behavior: residents are always filtered by `createdBy = req.user.id` (even if they send other filters); admin sees all. Sort `createdAt: -1`. Invalid filter values → `400`.

`200`:
```json
{
  "success": true,
  "data": [
    {
      "id": "…", "title": "Fix ceiling fan", "category": "Electrical",
      "priority": "High", "status": "Open", "hostelBlock": "A Block",
      "roomNumber": "204", "assignedTo": null,
      "createdBy": { "id": "…", "name": "Rohan Mehta" },
      "resolvedAt": null, "createdAt": "…", "updatedAt": "…"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 12, "totalPages": 2 }
}
```

**6. `POST /api/tickets`**
Body: `{ title, description, category, priority?, hostelBlock, roomNumber }`. `createdBy` comes from the token. Server forces `status: "Open"`, `assignedTo: null`, `resolvedAt: null`.
`201`: full ticket object (with `createdBy` name/email). `400` validation failed.

**7. `GET /api/tickets/:id`**
Access: owner or admin; otherwise `403`. Invalid ID → `400`; not found → `404`.
`200`: `{ "success": true, "data": { "ticket": {…}, "comments": [ { "id", "message", "author": { "id", "name", "role" }, "createdAt" } ] } }` — comments sorted oldest → newest.

**8. `PATCH /api/tickets/:id/status`**
Body: `{ "status": "In Progress" }`. Access checked first (non-owner resident → `403`). Transition and role rules in section 9.3. Side effects: entering `Resolved` sets `resolvedAt = now`; leaving `Resolved` (to `In Progress` or `Open`) clears `resolvedAt` to `null`.
`200`: updated ticket. Invalid transition → `400` with message `"Cannot change status from Open to Resolved"`. Role not allowed → `403`.

**9. `PATCH /api/tickets/:id/assign`**
Admin only. Body: `{ "assignedTo": "Ramesh – Electrician" }` or `{ "assignedTo": null }` to clear. Cannot assign a `Closed` ticket (`400`). `200`: updated ticket. `403` for residents.

**10. `POST /api/tickets/:id/comments`**
Body: `{ "message": "Electrician will visit at 5 PM" }`. Access: owner or admin.
`201`: comment with populated `author` (`id`, `name`, `role`).

### 9.3 Status transition table

```js
// server/src/services/ticketStatus.service.js
const ALLOWED_TRANSITIONS = {
  'Open':          ['In Progress'],
  'In Progress':   ['Resolved'],
  'Resolved':      ['Closed', 'In Progress'],
  'Closed':        ['Open'],
};

// Who may perform each transition:
// Open          -> In Progress : admin only
// In Progress   -> Resolved    : admin only
// Resolved      -> Closed      : ticket owner (resident) or admin
// Resolved      -> In Progress : ticket owner (resident) or admin
// Closed        -> Open        : admin only
```

Rule order in `assertTransition(current, next, user, ticket)`:
1. If `next === current` or not in `ALLOWED_TRANSITIONS[current]` → `400` invalid transition.
2. If transition requires admin and `user.role !== 'admin'` → `403`.
3. If transition is owner-or-admin and `user.role !== 'admin'` and `ticket.createdBy !== user.id` → `403`.
4. Otherwise allowed. This is a **pure function**, unit-tested against the whole matrix.

### 9.4 Dashboard stats

**`GET /api/dashboard/stats`** — scope is `{}` for admin, `{ createdBy: req.user.id }` for residents. All counts must include zero-valued enum keys so the UI never sees `undefined`.

```json
{
  "success": true,
  "data": {
    "total": 12,
    "byStatus": { "Open": 4, "In Progress": 3, "Resolved": 2, "Closed": 3 },
    "byCategory": { "Electrical": 5, "Plumbing": 3, "Carpentry": 1, "Internet": 2, "Cleaning": 1, "Other": 0 },
    "byPriority": { "Low": 2, "Medium": 6, "High": 4 },
    "unassignedOpen": 2,
    "recentTickets": [ /* 5 newest tickets, summary shape */ ]
  }
}
```
`unassignedOpen` counts tickets with status `Open` and `assignedTo: null` within scope (admins use it as a to-do signal).
---

## 10. Validation, error handling, and security

### 10.1 Validation rules (Zod, server-side)

| Input | Rules |
|---|---|
| `name` | string, trim, 2–50 |
| `email` | string, trim, lowercase, valid email, max 254 |
| `password` (register) | string, 8–72, at least one letter and one digit |
| `password` (login) | string, min 1 (no complexity rules on login) |
| `title` | string, trim, 5–100 |
| `description` | string, trim, 10–1000 |
| `category` | enum (6 values) |
| `priority` | enum `Low`, `Medium`, `High` |
| `hostelBlock` | string, trim, 2–30 |
| `roomNumber` | string, trim, 1–10 |
| `message` | string, trim, 1–500 |
| `assignedTo` | string trim 2–50, or `null` |
| `status` (body) | enum (4 values); transition rules applied afterwards |
| `:id` param | valid 24-hex ObjectId |
| list query | enums as above; `q` max 100; `page` int ≥ 1; `limit` int 1–50 (coerced from string) |

- Validation middleware receives `{ body, query, params }` schemas per route and replaces parsed values (trimmed/lowercased) on the request.
- Frontend performs matching client-side checks for fast feedback, but the backend is the source of truth.

### 10.2 Error handling

- `ApiError extends Error { statusCode, errors }` thrown by services/middleware.
- **Single centralized error handler** (last middleware) with this mapping:

| Error type | Status | Response |
|---|---|---|
| `ApiError` | its `statusCode` | its message + optional `errors` |
| `ZodError` | 400 | `"Validation failed"` + `errors: { field: message }` |
| Mongoose `ValidationError` | 400 | `"Validation failed"` + first message per field |
| Mongoose `CastError` | 400 | `"Invalid identifier"` |
| Duplicate key `11000` | 409 | `"Email is already registered"` (user) / `"Duplicate value"` |
| `JsonWebTokenError` | 401 | `"Invalid token"` |
| `TokenExpiredError` | 401 | `"Session expired, please log in again"` |
| `SyntaxError` from `express.json` (bad JSON) | 400 | `"Malformed JSON body"` |
| `entity.too.large` | 413 | `"Request body too large"` |
| Anything else | 500 | `"Something went wrong"` (stack only logged server-side, never sent) |

- `notFound` middleware after all routes returns `404 { success: false, message: "Route not found: GET /api/xyz" }`.
- Auth middleware: missing/malformed `Authorization` header → 401; expired/invalid token → 401; user no longer exists → 401.
- JSON body limit: `10kb`.

### 10.3 Security checklist

- [ ] Passwords hashed with `bcryptjs` (cost 10); `passwordHash` has `select: false` and is stripped in `toJSON`.
- [ ] JWT signed with `JWT_SECRET` (min 32 chars, validated at startup); expiry `7d`; payload `{ sub: userId }`.
- [ ] Registration ignores/strips `role`; admin exists only via seed script.
- [ ] Ownership enforced in services for ticket detail, comments, and owner-allowed transitions (never only in UI).
- [ ] Residents can never widen list scope with query params.
- [ ] `q` regex is escaped with `escapeRegex()` to prevent regex injection/ReDoS.
- [ ] `helmet`, `cors` with allowlist from `CLIENT_URL` (comma-separated), `express-rate-limit` on `/api/auth` (20 req / 15 min) and general `/api` (300 req / 15 min).
- [ ] `.env` gitignored; `.env.example` has placeholders only; secrets checked before pushing.
- [ ] CORS origin list does not use `*` in production.
- [ ] Error responses never expose stack traces, Mongo internals, or whether an email exists on login.

---

## 11. Frontend implementation plan

### 11.1 Core modules

- **`api/axios.js`**: `baseURL = import.meta.env.VITE_API_URL || '/api'`; request interceptor attaches `Authorization: Bearer <token>` from `localStorage`; response interceptor on `401` (excluding `/auth/login` and `/auth/register`) clears storage, fires an `auth:logout` event, and lets `AuthContext` redirect to `/login`.
- **`context/AuthContext.jsx`**: state `{ user, token, isLoading, isAuthenticated }`; methods `login`, `register`, `logout`. On mount, if a token exists, call `GET /auth/me`; if it fails, clear session. Token persisted under `campusfix_token`.
- **Route guards**: `ProtectedRoute` shows a full-page spinner while `isLoading`, redirects to `/login` (preserving `location` for post-login return) when unauthenticated. `PublicRoute` redirects authenticated users to `/`.
- **`useTickets(filters)`**: reads filters from `useSearchParams`, calls `GET /tickets`, returns `{ tickets, meta, loading, error, refetch }`; uses an ignore flag/AbortController to prevent stale responses on fast filter changes.
- **`useDebounce(value, 300)`**: debounces the search input before updating URL params.
- **Error extraction**: helper `getApiError(error)` returns `{ message, fieldErrors }` from the standard error envelope; used by all forms.

### 11.2 Page behavior

| Page | Key behaviors |
|---|---|
| Login | Email/password validation, submit loading state, inline error on 401, link to register, demo credential hint optional |
| Register | Name/email/password/confirm password; confirm checked client-side only; password rule hint; auto-login on success |
| Dashboard | Fetches `/dashboard/stats`; stat cards, category bars (CSS width %), recent tickets list; skeletons while loading; role-aware heading |
| Tickets | Filter bar (debounced search, 3 selects, Clear), ticket cards/table, pagination, empty state ("No tickets match your filters"), “+ New Ticket” |
| New Ticket | All fields, character hints, inline validation, API field errors, Cancel → back, success toast + redirect to detail |
| Ticket Detail | Header with badges & meta, description, comments list + composer, admin panel (assignment + allowed next-status buttons only), resident actions on `Resolved` tickets (Confirm Fix / Reopen Issue) with confirm dialog; refresh after each mutation |
| NotFound | Friendly message + link to dashboard |

### 11.3 Component rules

- Reusable primitive components (`Button`, `Input`, `Select`, `Textarea`, `Badge`, `Spinner`, `EmptyState`, `ErrorState`, `ConfirmDialog`) take props for variants/states; no duplicated Tailwind class strings for the same element.
- Constants in `utils/constants.js`: statuses, categories, priorities, status→badge color map, status→allowed-next map (for showing buttons; backend still enforces).
- Every API-driven view handles **loading / error / empty / success**.
- No page component should exceed ~200 lines; extract child components/hooks when it does.

---

## 12. Testing strategy

### 12.1 Backend tests (~35 integration + transition unit tests)

**Tooling:** Vitest + Supertest + `mongodb-memory-server` + `cross-env` not required if Vitest config sets `NODE_ENV=test`.
**Isolation:** each test file starts its own in-memory Mongo server in `beforeAll`, connects Mongoose, clears all collections in `beforeEach`, disconnects and stops in `afterAll`. `app.js` is imported directly (no listening port). Factories create users/tickets and sign JWTs with the test secret.
**Fallback:** first run downloads a MongoDB binary (~70 MB). If blocked on the local network, set `TEST_MONGO_URI` to a local test database and have the helper use it instead.

| Suite | Cases |
|---|---|
| Auth | register success (role resident, no passwordHash in response, token present); payload `role: "admin"` still yields resident; duplicate email (case-insensitive) → 409; invalid email/short password/missing name → 400; login success; wrong password and unknown email → 401 with identical message; `/me` with valid/missing/invalid token; token of deleted user → 401 |
| Tickets | resident creates → 201 with `createdBy`, `status: Open`, `resolvedAt: null`; invalid fields/enums → 400; resident list contains only own tickets; admin list contains all; each filter and combined filters; search case-insensitive; search with regex metacharacters (`(`, `[`) does not crash; pagination meta; invalid query params → 400; resident viewing another's ticket → 403; admin viewing it → 200; unknown id → 404; malformed id → 400 |
| Status | pure transition function covers every allowed and disallowed pair; admin happy path `Open → In Progress → Resolved` sets `resolvedAt`; owner `Resolved → Closed`; non-owner resident → 403; owner reopens `Resolved → In Progress` clears `resolvedAt`; admin `Closed → Open` clears `resolvedAt`; same-status and skipped transitions → 400; resident attempting admin-only transitions → 403 |
| Assignment | admin assigns and clears; resident → 403; invalid/too-long name → 400; assigning a `Closed` ticket → 400 |
| Comments | owner and admin can add; non-owner → 403; empty/too-long → 400; detail returns comments oldest→newest with populated author |
| Dashboard | resident stats scoped to own tickets; admin global; zero-valued keys present when no tickets; `unassignedOpen` correct |
| Errors | unknown route → JSON 404; malformed JSON → 400; oversized body → 413 |

*Assertion quality rule:* check response bodies **and** database state (e.g., `resolvedAt` actually saved, ticket count unchanged after a forbidden create).

### 12.2 Frontend tests (~8–10 with Vitest + React Testing Library + jsdom)

Mock API modules with `vi.mock`; render with a helper providing `MemoryRouter` and an auth context value; use `userEvent` for interactions.

1. `LoginPage`: empty submit shows required errors; API 401 shows error message; success calls `login` and navigates to `/`.
2. `RegisterPage`: mismatched confirm password blocks submit; valid submit calls API.
3. `ProtectedRoute`: unauthenticated user is redirected to `/login`; authenticated user sees content.
4. `PublicRoute`: authenticated user visiting `/login` is redirected to `/`.
5. `StatusBadge` / `PriorityBadge`: render correct labels for every value.
6. `TicketCard`: renders title, badges, location, and formatted date.
7. `TicketsPage`: shows list from mocked API; shows empty state; shows error state with retry.
8. `NewTicketPage`: short title shows inline error without calling API; API field errors are displayed.
9. `TicketStatusControls` (admin): buttons show only allowed next statuses for `Open`, `Resolved`, `Closed`.
10. `TicketDetailPage` (resident on resolved ticket): shows Confirm Fix / Reopen and hides admin assignment panel.

### 12.3 Manual QA checklist (`docs/TESTING.md`)

- [ ] Resident: register → login → create ticket → comment → logout
- [ ] Admin: login → filter → assign → In Progress → Resolved
- [ ] Resident: Confirm Fix → Closed; and separately Reopen → In Progress
- [ ] Admin: reopen Closed → Open
- [ ] Resident cannot open another resident's ticket URL (`/tickets/<other-id>` shows access error)
- [ ] Filters + search + pagination survive page refresh (URL params)
- [ ] Deep link refresh on deployed site (`/tickets/xyz`) does not 404
- [ ] Mobile width 375px: no horizontal scroll, nav usable
- [ ] API down / wrong `VITE_API_URL`: friendly error state, not a blank page
- [ ] Expired or tampered token → redirected to login with message
- [ ] Both Chrome/Edge and Firefox checked
- [ ] Lighthouse quick check: no major accessibility errors on login/tickets

### 12.4 Optional stretch

- Playwright smoke test: register → create ticket → admin resolves → resident closes (run against a seeded test DB).
- CI runs `lint`, backend tests, frontend tests, and client build on every push.

---

## 13. Environment, configuration, and scripts

### 13.1 Environment variables

**`server/.env.example`**
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/campusfix?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_random_string_of_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
- `config/env.js` validates these with Zod at startup and exits with a clear message if invalid/missing.
- `CLIENT_URL` accepts comma-separated origins (local + deployed frontend).
- Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

**`client/.env.example`**
```env
VITE_API_URL=http://localhost:5000/api
```

### 13.2 Workspace scripts (root `package.json`)

```json
{
  "private": true,
  "workspaces": ["client", "server"],
  "scripts": {
    "dev": "concurrently -n server,client -c blue,green \"npm run dev -w server\" \"npm run dev -w client\"",
    "build": "npm run build -w client",
    "test": "npm run test -w server && npm run test -w client",
    "lint": "npm run lint -w server && npm run lint -w client",
    "seed": "npm run seed -w server"
  }
}
```

- **Server scripts:** `dev` (`node --watch src/server.js`), `start` (`node src/server.js`), `test` (`vitest run`), `seed` (`node src/scripts/seed.js`), `lint` (`eslint .`).
- **Client scripts:** `dev` (`vite`), `build` (`vite build`), `preview` (`vite preview`), `test` (`vitest run`), `lint` (`eslint .`).
- Cross-platform note: avoid inline `NODE_ENV=test` in npm scripts (fails on Windows `cmd`); set it in `vitest.config.js` / test setup instead.

### 13.3 Local run (target README experience)

```bash
git clone https://github.com/<username>/campusfix-mern.git
cd campusfix-mern
npm install
# create server/.env and client/.env from the examples
npm run seed        # seeds demo users + tickets into MONGO_URI
npm run dev         # API on :5000, client on :5173
```

Troubleshooting notes to document: Mongo `ECONNREFUSED`/auth error → check URI, password encoding, Atlas Network Access; CORS error → `CLIENT_URL` must exactly match the browser origin; port in use → change `PORT` and `VITE_API_URL`; memory-server download failure → set `TEST_MONGO_URI`; blank page after deploy → check `VITE_API_URL` and SPA rewrite.

---

## 14. Deployment plan

| Component | Service | Configuration |
|---|---|---|
| Database | MongoDB Atlas M0 | Dedicated `campusfix` DB, DB user with read/write, strong password, network access configured, URI in server env only |
| API | Render (or Railway) Web Service | Root directory `server`; build `npm install`; start `npm start`; health check `/api/health`; env vars `NODE_ENV=production`, `PORT` (provider), `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` |
| Client | Vercel (or Netlify) | Root directory `client`; build `npm run build`; output `dist`; env `VITE_API_URL=https://<api-host>/api`; SPA rewrite all routes to `/index.html` |

**Deployment order:** Atlas → deploy API skeleton early (Day 1) → verify `/api/health` → configure CORS with final frontend URL → deploy client → set `CLIENT_URL` to the final frontend origin → run seed against Atlas → smoke-test live flows.

**Post-deploy verification checklist**
- [ ] `GET https://<api>/api/health` returns 200 with `db: "connected"`.
- [ ] Register/login works from the deployed frontend (no CORS/network errors in console).
- [ ] Refreshing `/tickets/<id>` directly loads the app (SPA rewrite works).
- [ ] Seed demo accounts can complete the full resident + admin flow.
- [ ] Tokens/secrets are only in provider dashboards, never in repo.
- [ ] Free-tier cold start noted in README ("first request may take ~30–50s").

---

## 15. Seed data and demo accounts

`server/src/scripts/seed.js`:
- Connects using `MONGO_URI`; refuses to run when `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`; prints a clear warning that it deletes existing `users`, `tickets`, and `comments`.
- Creates users (passwords hashed with bcrypt):

| Role | Name | Email | Password |
|---|---|---|---|
| Admin | Campus Admin | `admin@campusfix.dev` | `Admin@1234` |
| Resident | Rohan Mehta | `resident@campusfix.dev` | `Resident@1234` |
| Resident | Sneha Patil | `resident2@campusfix.dev` | `Resident@1234` |

- Creates 12 tickets spread across: `Open` (4), `In Progress` (3, assigned), `Resolved` (2, with `resolvedAt`), `Closed` (2, with `resolvedAt`); all 6 categories; all 3 priorities; blocks A/B/C and various rooms; authored by both residents; some with 1–3 comments from residents and admin (including a resolved ticket with comments, ready for live demo).

---

## 16. Git, GitHub, and CI

- **Commit style:** Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`). Small, logical commits — never one bulk commit.
- **Planned commit sequence:**
  1. `chore: initialize monorepo with client and server workspaces`
  2. `docs: add project plan and README skeleton`
  3. `feat(server): add env config, db connection, and health endpoint`
  4. `feat(server): add user, ticket, and comment models`
  5. `feat(server): add auth register, login, and me endpoints`
  6. `feat(server): add ticket create, list, detail with filters and pagination`
  7. `feat(server): add status workflow, assignment, and comments`
  8. `feat(server): add dashboard stats endpoint`
  9. `chore(server): add seed script and demo accounts`
  10. `test(server): add auth integration tests`
  11. `test(server): add ticket, status, comments, dashboard tests`
  12. `feat(client): add auth context, axios client, and route guards`
  13. `feat(client): add login and register pages`
  14. `feat(client): add dashboard, ticket list, filters, and pagination`
  15. `feat(client): add ticket creation, detail, comments, and admin controls`
  16. `test(client): add component and page tests`
  17. `chore: add CI workflow, lint, and formatting config`
  18. `docs: add README, screenshots, testing notes, and Code0 log`
  19. `fix: ...` for real deployment/integration bugs (record these — useful for Code0 activity 4)
- **Branches:** optional feature branches with merge commits; trunk-based commits to `main` are acceptable if history is clean.
- **`.gitignore`:** `node_modules/`, `.env`, `.env.*` (but `!.env.example`), `dist/`, `coverage/`, `*.log`, `.DS_Store`, `test-results/`, `playwright-report/`.
- **CI (`.github/workflows/ci.yml`):** on push/PR → checkout, Node 20 with npm cache, `npm ci`, `npm run lint`, `npm test` (env: `NODE_ENV=test`, `JWT_SECRET` test value), `npm run build`. Backend tests use `mongodb-memory-server` on `ubuntu-latest`.
- **Quality tooling:** ESLint flat config (JS recommended; React hooks + refresh plugins on client; Node globals on server), Prettier config, no unused vars.
- **Before making repo public / submitting:** `git status` clean, `git log --stat` reviewed, search history for secrets/connection strings, confirm `.env.example` only, confirm GitHub repo is public and CI badge green.
---

## 17. Code0 AI development plan

**Setup:** Install the Code0 VS Code extension from the marketplace link in the email, complete its onboarding/sign-in, and open the `campusfix-mern` repo folder so it can reference workspace files. Record actual sessions while working — prompts, outputs, screenshots, what you changed, and how you verified it.

**Rules of engagement**
1. **Never commit AI output you cannot explain line by line.** Ask Code0 follow-up questions or rewrite it yourself.
2. **Verify independently:** run tests, reproduce bugs before/after, check HTTP status codes and database state, review diffs.
3. **Keep a raw log** in `docs/code0-log.md` as you go; condense into 3–5 entries in the README.
4. **Log rejected or corrected suggestions too** — showing critical review scores better than pretending everything worked.
5. **Do not fabricate activities.** If a planned activity doesn't happen as described, document what actually happened instead.

### 17.1 Planned activities (fill with real results during build)

**Activity 1 — Plan and API contract review (Day 1, before coding)**
- *Goal:* catch missing edge cases, security gaps, or over-engineering before writing code.
- *Prompt to Code0:* "Review this implementation plan for a MERN hostel maintenance tracker: [paste data model, status table, endpoint list]. Identify missing edge cases, authorization risks, and anything over-engineered. Ask clarifying questions before suggesting changes."
- *Independent verification:* compare each suggestion against the assessment scope and rubric; accept/reject explicitly; update `docs/PLAN.md`; confirm status-transition and permission rules are testable.
- *Outcome to record:* accepted suggestions, rejected suggestions + reasons, commit hash of plan update, screenshot of session.

**Activity 2 — Validation schemas and error handler (backend foundation)**
- *Goal:* draft Zod schemas for auth/ticket/comment inputs and an Express error handler mapping Zod, Mongoose, duplicate key, and JWT errors.
- *Prompt to Code0:* "Using these field rules and response envelope, write Zod schemas and an Express 5 error handler for ZodError, Mongoose ValidationError, CastError, duplicate key 11000, JWT errors, malformed JSON, and payload too large. Return the standard error envelope."
- *Independent verification:* review every branch; write integration tests for invalid fields, duplicate email, malformed ObjectId, malformed JSON, unknown route; confirm no stack trace or Mongo internals leak; confirm HTTP status codes match the API spec.
- *Outcome to record:* files created, corrections you made, tests passing, commit hash.

**Activity 3 — Auth and RBAC middleware review (backend security)**
- *Goal:* implement/verify JWT auth middleware, `requireRole`, and ownership checks.
- *Prompt to Code0:* "Draft JWT auth middleware that verifies the token, loads the user fresh from the DB without passwordHash, and returns 401 for missing/invalid/expired tokens or deleted users. Then review my ticket service for authorization bypasses."
- *Independent verification:* tests for missing/invalid/expired token, deleted user, `role: "admin"` sent to register, resident accessing another resident's ticket/comments/status, resident attempting admin-only transitions; manual curl/Thunder Client check; confirm passwordHash never appears in responses.
- *Outcome to record:* middleware code, bypasses found (if any), tests added, commit hash.

**Activity 4 — Debugging a real bug (Day 2–3, whenever it occurs)**
- Likely real candidates: CORS failure on deployed frontend, regex crash on search input containing `(`, invalid ObjectId returning 500, 401 redirect loop, refresh 404 on deployed SPA route, `resolvedAt` not cleared on reopen.
- *Record:* symptom, steps to reproduce, exact error/stack, prompt to Code0 with relevant code and error, root cause, fix, regression test added, before/after verification.
- *Outcome to record:* root cause explanation in your own words, fix commit, regression test passing.

**Activity 5 — Test generation and gap review (Day 3)**
- *Goal:* expand test coverage and catch weak assertions.
- *Prompt to Code0:* "Given these ticket routes and service rules, propose Supertest integration cases for auth boundaries, validation, filters, pagination, and every status transition. Include expected status codes and what to assert in the database."
- *Independent verification:* run the generated tests, delete or rewrite tests that only check status codes or are redundant, intentionally break one rule (e.g., allow `Open → Resolved`) to confirm a test fails, then restore and confirm green.
- *Outcome to record:* number of tests added/rewritten, bugs caught by new tests, final pass count, commit hash.

### 17.2 Raw log template (`docs/code0-log.md`)

```markdown
## Session N — <short title>
- Date / phase:
- Goal:
- Files in context:
- Prompt(s) used (verbatim or key excerpt):
- Code0 output summary:
- What I independently verified (commands, tests, manual checks):
- What I changed or rejected, and why:
- Outcome (files, commit hash, test result):
- Evidence (screenshot path):
- What I learned / can explain:
```

---

## 18. 72-hour execution schedule

> Hours are focused effort (~23h total), leaving buffer within 72 hours. Each block ends with a commit.

### Day 1 — Plan, foundation, complete backend (~8h)

| Time | Tasks | Exit criterion |
|---|---|---|
| 0:00–0:30 | Install Code0 + verify; create repo, `.gitignore`, workspace skeleton, `docs/PLAN.md` (this file), README skeleton | First commit pushed |
| 0:30–1:15 | Activity 1 with Code0: plan review; finalize API contract & rules | Plan refined with real notes in `docs/code0-log.md` |
| 1:15–1:45 | Deploy skeleton API (`/api/health`) to Render + blank client to Vercel | Live health endpoint returns 200 |
| 1:45–3:00 | Env config, DB connection, `app.js`/`server.js`, models, `ApiError`, error handler, notFound | Server starts; `/api/health` shows DB connected |
| 3:00–4:45 | Auth module (register/login/me, JWT + role middleware), Activity 2/3 support | Auth works via manual requests; passwordHash never returned |
| 4:45–7:15 | Ticket module: create/list/detail (filters, search, pagination, access), status service, assign, comments | All endpoints work manually for both roles |
| 7:15–8:00 | Dashboard stats, seed script, login/logout smoke checks | Demo accounts + 12 tickets seeded locally |

### Day 2 — Backend tests + complete frontend (~8.5h)

| Time | Tasks | Exit criterion |
|---|---|---|
| 0:00–1:00 | Test setup (Vitest, Supertest, memory server, factories); auth + error tests | Auth/error suites green |
| 1:00–2:30 | Ticket, status, assignment, comment, dashboard tests; fix bugs caught (record Activity 4/5) | All backend tests green; DB-state assertions included |
| 2:30–3:30 | Frontend foundation: Vite + Tailwind, router, Axios client, `AuthContext`, guards, Login/Register | Register/login/logout work against local API |
| 3:30–5:30 | Dashboard, Tickets list (URL-driven filters/search/pagination), New Ticket form | Resident flow works end-to-end |
| 5:30–7:00 | Ticket detail, comments, admin controls (assign/status), resident confirm/reopen actions | Admin + resident lifecycle works end-to-end |
| 7:00–8:00 | UX polish: skeletons, empty/error states, toasts, confirm dialog, responsive check | All views handle loading/error/empty/success |
| 8:00–8:30 | Full manual integration pass for both roles; log bugs | No known blocker bugs in local flows |

### Day 3 — Tests, deploy, docs, verification (~7h)

| Time | Tasks | Exit criterion |
|---|---|---|
| 0:00–1:00 | Frontend tests (RTL); fix failures | Frontend suites green |
| 1:00–1:45 | ESLint/Prettier clean-up; CI workflow; verify lint + tests + build locally | CI green on push |
| 1:45–3:15 | Production deploy: Atlas, seed Atlas data, API env/CORS, Vercel env + SPA rewrite; smoke test live flows; fix deployment bugs | Live app completes both workflows |
| 3:15–4:15 | Screenshots/GIF of dashboard, list, detail (resident + admin), deployed app; write `docs/TESTING.md` | Screenshots in `docs/screenshots/` |
| 4:15–5:30 | Final README (all 9 required items), Code0 section from raw log, limitations, API table | README complete and accurate |
| 5:30–6:15 | Fresh-clone test in temp folder following README only; run tests/build; check live links, demo creds, secrets scan, repo public | Every README instruction verified |
| 6:15–7:00 | Buffer; rehearse 5-minute demo; prepare explanation notes; submit email | Submission sent with time to spare |

**Scope gate:** if Day 2 ends with unfinished MVP, cut time from stretch items only. Never cut tests, deployment, README, or Code0 documentation.

---

## 19. README outline (maps to all 9 required items)

```markdown
# CampusFix — Hostel & Campus Maintenance Tracker
Short description + live links + demo credentials table

## 1. Problem & Overview
## 2. Features & User Workflows
## 3. Tech Stack
## 4. Architecture
   - Diagram (Mermaid/image), folder structure, request flow, design decisions
## 5. Getting Started (Setup & Installation)
   - Prerequisites, clone, install, env vars, seed
## 6. Running the Application
   - Local dev, production build, test commands, troubleshooting
## 7. API Reference & Data Model
## 8. Screenshots / Demo
   - Dashboard, tickets list, ticket detail (admin + resident), mobile view
   - Optional: short Loom/MP4 walkthrough link
## 9. AI Development Experience with Code0
   - Summary + 3–5 activities (goal, prompt, output, independent verification, outcome)
## 10. Testing
   - How to run, what is covered, manual QA summary, known gaps
## 11. Design Trade-offs
## 12. Known Limitations
## 13. Future Improvements
```

**README quality rules:** commands must be copy-pasteable; credentials shown are demo-only; screenshots are from the deployed app; limitations are honest; no exaggerated claims; links tested in an incognito window.

---

## 20. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope creep delays core quality | Enforce MVP list; stretch only after Day 3 gate |
| Deployment surprises (CORS, SPA 404, cold start) | Deploy skeleton on Day 1; follow section 14 checklist; smoke test live early |
| Tests slow/flaky or memory-server download blocked | Per-file memory server; clear collections in `beforeEach`; `TEST_MONGO_URI` fallback |
| Windows script incompatibilities | Avoid inline env vars; use Vitest config; cross-platform npm scripts |
| Styling consumes too much time | Small UI primitives + consistent tokens; no animation libraries |
| Secret accidentally committed | `.gitignore` before first commit; scan diff/history before public push; demo creds only |
| Code0 output is wrong or not understood | Review, test, rewrite; keep decision notes; never commit unexplained code |
| Code0 unavailable during a phase | Continue with docs/tests; log only real sessions; document actual usage |
| Running out of time for README | Draft sections incrementally during Days 1–2; finalize Day 3 |
| Free-tier cold start during evaluation | README note; keep demo warm; optional health ping before submission |

---

## 21. Known limitations and future work

**Limitations (document in README)**
- Single-campus scope; no multi-tenant organizations.
- JWT stored in `localStorage` (XSS exposure); httpOnly cookies + CSRF protection would be stronger.
- No real-time updates (Socket.IO/polling); UI refreshes on user action.
- No file/image attachments.
- Assignment is a free-text staff name, not a technician account with its own queue.
- Regex search over title/description only; not full-text indexed.
- No email notifications, password reset, or account management UI.
- No audit/status-history trail; only timestamps (`createdAt`, `resolvedAt`, `updatedAt`).
- In-memory rate limiting is per-instance; needs a shared store for horizontal scaling.
- Free hosting cold starts; demo database is reset by the seed script.

**Future improvements:** technician role + queues, attachments, real-time updates, email notifications, refresh tokens + httpOnly cookies, status history, analytics charts, Atlas Search, Playwright E2E, TypeScript migration, Docker setup.

---

## 22. Interview preparation

Be able to answer these **without notes**:
1. Why this project, and why did you cut the features you cut?
2. Walk through a request end-to-end from clicking "Create Ticket" to MongoDB and back.
3. Why separate controllers and services? Why is `app.js` separate from `server.js`?
4. How does JWT auth work here? What is in the token? Where is it stored and what are the risks?
5. How is authorization enforced for ticket detail, comments, assignment, and status changes? Where could a bypass happen?
6. Explain the status transition rules and where you would add a new status or transition.
7. What happens on invalid ObjectId, duplicate email, malformed JSON, or expired token? Which layer handles each?
8. How do tests isolate the database? What do they assert besides status codes? Describe a bug a test caught.
9. Why Context instead of Redux? How do loading/error/empty states work? How are stale search responses avoided?
10. Why is `q` regex-escaped? Why is `limit` capped at 50?
11. How does deployment work (env vars, CORS, SPA rewrite, seed safety)?
12. Show one Code0 session: what it produced, what was wrong, how you verified it.

**Be ready for live modification drills:**
- Add a new category (constants + enum + test) or a new list filter.
- Change an error message/status and update its test.
- Add a field to Ticket (model → validator → response → UI).
- Write a test for a transition you haven't tested.

**5-minute demo script**
1. Resident login → dashboard → create ticket (show one validation error first) → comment.
2. Logout → admin login → filter → assign → In Progress → Resolved.
3. Resident → Confirm Fix → Closed (and mention Reopen path); dashboard counts update.
4. Briefly show repo/README/tests/CI and one architecture point.

---

## 23. Final definition of done and submission checklist

**Definition of Done (MVP)**
- [ ] All F1–F12 features work locally and on the deployed URL.
- [ ] Backend and frontend test suites pass; CI green.
- [ ] Lint/Prettier clean; no debug `console.log`s or dead code.
- [ ] README complete with real screenshots, limits, and 3–5 real Code0 activities.
- [ ] Every file can be explained by the candidate.

**Submission checklist**
- [ ] GitHub repo is public; name/description/about set; README renders correctly.
- [ ] Commit history is meaningful; no secrets in current files or history.
- [ ] `.env.example` present in both workspaces; setup works from a fresh clone.
- [ ] Live frontend, live API health URL, and demo credentials verified in incognito.
- [ ] `docs/TESTING.md`, `docs/code0-log.md`, screenshots committed.
- [ ] Short demo video recorded (recommended) and uploaded/linked accessibly.
- [ ] Submission email includes repo link, live links, demo credentials, short summary, and note about free-tier cold start.
- [ ] Submitted well before the 72-hour deadline.



