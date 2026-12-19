# CampusFix — Testing Guide

This document records how CampusFix is tested and what was verified manually. It complements the automated suites.

## Test commands

From the repository root:

```bash
npm run lint          # ESLint for server + client
npm test              # backend integration tests, then frontend tests
npm run build         # production client build
```

Or individually:

```bash
npm run test -w server
npm run test -w client
```

## Backend tests

- **Framework:** Vitest + Supertest.
- **Database:** `mongodb-memory-server` (isolated in-memory MongoDB), or an external test database when `TEST_MONGO_URI` is set.
- **Isolation:** each test file connects in `beforeAll`, clears every collection in `beforeEach`, and disconnects in `afterAll`.
- **App import:** `server/src/app.js` exports the Express app without calling `listen`, so tests exercise the real middleware chain.
- **Binary version:** `server/tests/setup.js` pins `MONGOMS_VERSION=7.0.14` by default because the 8.3 binary failed to start on the Windows development machine. Set `MONGOMS_VERSION` yourself to use another version.

If the in-memory binary cannot run on your machine (for example, a Windows DLL issue), create a separate database named `campusfix_test` on your MongoDB cluster and add this to `server/.env`:

```env
TEST_MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/campusfix_test?retryWrites=true&w=majority
```

The test helper refuses to run unless the database name is exactly `campusfix_test`, so your development/demo data is never touched.

### What the backend suite covers

| Suite | Coverage |
|---|---|
| Auth | registration, forced resident role, duplicate email, validation, password letter+number rules, login success/failure, rate limiting 429, `/me`, missing/invalid/expired/deleted-user tokens |
| Tickets | create with server-owned fields, validation, role-scoped lists, forged token role claim ignored, filters, search escaping, pagination, detail access, 404/400 handling |
| Status | every allowed/disallowed transition, admin-only transitions (pure + API), owner-only close/reopen, `resolvedAt` behaviour, malformed id |
| Assignment | admin assign/clear, resolved ticket allowed, resident forbidden, invalid name, closed ticket forbidden |
| Comments | owner/admin create on any status, non-owner forbidden, validation, chronological order, missing/malformed ticket |
| Dashboard | resident scoping, admin campus-wide stats, zero-value keys, unassigned open count, recent ticket ordering |
| Errors | health endpoint, JSON 404, malformed JSON, oversized body, validation envelope |

## Frontend tests

- **Framework:** Vitest + React Testing Library + `jsdom`.
- **Mocking:** API modules are mocked with `vi.mock`; pages are rendered inside `MemoryRouter` and a real `AuthContext.Provider` with a test auth value.
- **Coverage:** login validation/error/success, register mismatch/success, protected/public route guards, badges, ticket card, ticket list loading/empty/error+retry, filters, debounced search, pagination, clear filters, new-ticket validation/empty fields/in-flight disabled/server errors/navigation, status controls per role, ticket detail resident/admin behaviour, comment rendering/posting, transition confirmation (close and reopen), failed transition toast, admin assignment call.

## Manual QA checklist

Run the app locally (or use the deployed demo) and verify:

- [ ] Register a new resident → automatically logged in → dashboard loads.
- [ ] Create a ticket with every field → redirected to detail → ticket appears in “My Tickets”.
- [ ] Validation: short title, short description, missing category, missing block/room all show inline errors.
- [ ] Resident cannot see another resident's ticket by changing the URL (403 message, no data).
- [ ] Admin login → sees all tickets and campus-wide stats.
- [ ] Admin assigns staff → assignment appears on the ticket and in the list.
- [ ] Admin moves `Open → In Progress → Resolved`; `resolvedAt` appears.
- [ ] Resident confirms fix → `Resolved → Closed`; confirmation dialog is shown first.
- [ ] Resident reopens → `Resolved → In Progress`; `resolvedAt` is cleared.
- [ ] Admin reopens `Closed → Open`.
- [ ] Comments: owner and admin can post; other residents are blocked; newest comment appears immediately.
- [ ] Search and filters update the URL, survive refresh, and pagination resets on filter change.
- [ ] Deep link refresh on the deployed client (e.g. `/tickets/<id>`) does not 404.
- [ ] Expired/tampered token redirects to login.
- [ ] API unavailable → friendly error state with retry, not a blank page.
- [ ] Mobile width (375 px): no horizontal scroll, navigation menu usable.
- [ ] Keyboard: tab through login and new-ticket forms; focus rings visible; dialogs close with Escape.

## Verification log

Fill this in after each run. Keep the command output or a screenshot in `docs/screenshots/`.

| Date | Command / check | Result | Notes |
|---|---|---|---|
| 2026-12-18 | `npm run lint` | pass | server + client |
| 2026-12-18 | `npm run build -w client` | pass | production bundle built |
| 2026-12-18 | `npm test -w client` | 25 passed | 9 files |
| 2026-12-18 | `npm test -w server` | 49 passed | 6 files, MongoDB 7.0.14 in-memory |
| 2026-12-19 | `npm run lint` | pass | server + client (includes new edge-case tests) |
| 2026-12-19 | `npm test -w server` | 57 passed | 6 files; 8 edge-case tests added from Code0 Activity 5 review |
| 2026-12-19 | `npm test -w client` | 36 passed | 9 files; 11 edge-case tests added, clear-filters search bug fixed |
| 2026-12-19 | `npm run build` | pass | production client build after tests/fix |
| 2026-12-19 | Mutation check | caught | removed `Closed->Open` from `ADMIN_ONLY_TRANSITIONS`; 2 status tests failed; reverted |
| 2026-12-18 | Manual QA | passed | local app: login, create/list/filter tickets, assign, status transitions, comments, access denial |
| 2026-12-18 | Deployed API `/api/health` | ok | `https://campusfix-api-inml.onrender.com/api/health` returns `status: ok`, `db: connected` |
| 2026-12-18 | Deployed frontend bundle | pass | production bundle calls `https://campusfix-api-inml.onrender.com/api` (no `localhost` URLs) |
| 2026-12-18 | Deployed CORS preflight + login | pass | `Access-Control-Allow-Origin` echoes `https://campusfix-gray-phi.vercel.app`; admin login 200, token returned, no `passwordHash` |
| 2026-12-18 | Deployed API data | pass | admin `/tickets` returns 12 seeded tickets with pagination; `/dashboard/stats` totals 12; `/auth/me` returns admin |
