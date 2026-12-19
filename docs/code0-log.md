# Code0 Development Log

This file records the **real** Code0 (CodeZero) sessions used while building CampusFix.
Entries must be written from actual sessions — never invent a Code0 response. Replace each
`_[fill ...]_` placeholder right after you finish the session.

Code0 setup: VS Code extension `frigga.code0` v2.3.5, provider **OpenRouter** with a free model.
Never paste `server/.env`, `client/.env`, MongoDB URIs, or JWT secrets into Code0.

---

## Setup — Code0 installation and provider connection

- **Date:** 2026-12-18
- **Phase:** Phase A — environment setup
- **Code0 version:** 2.3.5 (VS Code extension `frigga.code0`)
- **Provider:** OpenRouter (free model)
- **Frigga account / organization:** Personal account (no organization shown)
- **Goal:** Confirm Code0 can see this workspace and is ready for development.
- **Test prompt used:**
  > “Confirm you can see this workspace. What files and folders are currently here?”
- **Code0 response summary:** Code0 listed the folders `client`, `docs`, `server`, and `.github`, and the files `.editorconfig`, `.gitattributes`, `.gitignore`, `.prettierignore`, `.prettierrc`, `package-lock.json`, `package.json` (noting MERN stack, Node >= 20, private, workspaces `client` & `server`), and `README.md`. It also noted that hidden files and build-output folders exist but were not shown, and that the project uses standard npm scripts (`dev`, `build`, `test`, `lint`, `seed`).
- **Independent verification:** All listed folders and files exist at the repo root; `package.json` matches the described MERN workspace setup, and `README.md` exists.
- **Outcome:** Code0 chat works with OpenRouter; ready for Activity 1.
- **Evidence:** No screenshot captured; workspace listing verified directly against the repo root.

---

## Activity 1 — Plan and API contract review

- **Date / phase:** 2026-12-18 — after backend, frontend, and tests were implemented
- **Goal:** Have Code0 review `docs/PLAN.md` for missing edge cases, security gaps, and over-engineering before/while implementing the plan.
- **Files in context:** `docs/PLAN.md` (sections 3, 8, 9, 10, 17)
- **Prompt used:**
  > “Read `docs/PLAN.md` for the CampusFix MERN project. Act as a senior full-stack reviewer. 1) Summarize the planned data model, status transition rules, and API endpoints. 2) Identify missing edge cases or security risks. 3) Point out anything over-engineered for a 72-hour internship assessment. Do not write code or edit files. Cite section numbers. Ask clarifying questions if needed.”
- **Code0 output summary (actual response, condensed):**
  - Claimed the User model uses `fullName`; Ticket embeds a `comments` array and has `closedAt`; Comment uses `content` and `createdBy` (cited “Sections 15, 67–68”).
  - Claimed `Resolved → Open` is the reopen transition and that `Open → In Progress` happens via `PATCH /:id/assign`; listed `POST /tickets` as “Resident only”.
  - Claimed missing edge cases: no ObjectId validation, no email normalization, no explicit 400 for `PATCH /assign` on Closed, no Closed-transition rule, no comment ownership enforcement, no `page > 0` / limit validation.
  - Claimed security gaps: no auth rate limiting, unvalidated `assignedTo`, no CSRF protection, no `q` length cap, `resolvedAt` set on every status update, no XSS sanitization, no assigned-user existence check.
  - Suggested cutting `assignedTo` (described both as a `User` ref and as removable), collapsing UI primitives, replacing category breakdown bars with counts, and avoiding a CI matrix; said comment edit/delete and technician accounts were in the model.
- **What I independently verified (against the real files):**
  - The response did **not** match `docs/PLAN.md`: the file has 23 sections and the cited section/line numbers (e.g. “67–68”, “1123”, “89”, “86”, “102”) do not exist. Actual model/contract: `name` (`User.js`), separate `Comment` collection with `message`/`author` (`Comment.js`), `assignedTo` is a validated **string**, no `closedAt`, transitions exactly `Open → In Progress` (admin), `In Progress → Resolved` (admin), `Resolved → Closed | In Progress` (owner/admin), `Closed → Open` (admin) (`ticketStatus.service.js`). `POST /tickets` allows any authenticated user (PLAN §3/§9.1).
  - Every real gap Code0 listed is already handled and covered: ObjectId Zod regex (`common.validator.js`) + tests (`tickets.test.js`: “400 for a malformed id”); email trim/lowercase + case-insensitive duplicate test (`auth.validator.js`, `auth.test.js`); page ≥ 1, limit 1–50, `q` max 100 (`ticket.validator.js`); Closed assignment returns 400 (`ticket.service.js:121`) and is tested; non-owner comments get 403 (`comment.service.js`) and are tested; auth limiter 20/15 min (`auth.routes.js`) plus global limiter (`app.js`); `assignedTo` Zod + Mongoose constraints; `resolvedAt` only set on Resolved and cleared on reopen (`ticket.service.js:97–104`, status tests).
  - Refuted by code: no embedded comments, no comment edit/delete fields, no technician accounts or User ref for `assignedTo`, no multi-step form, no CI matrix (single Node 22 job in `.github/workflows/ci.yml`), search regex is escaped and length-capped, Dashboard is CSS bars not a chart library. CSRF is not applicable to `Authorization: Bearer` tokens (localStorage XSS trade-off is already documented in PLAN §7.3 and README).
  - Commands: `npm run lint`, `npm run build`, `npm test` (server 49 passed, client 25 passed).
- **What I accepted / rejected, and why:**
  - **Acknowledged (no code change):** XSS risk from storing JWT in `localStorage` is real and already documented as a production trade-off; httpOnly cookies + CSRF would be future work.
  - **Rejected as already implemented:** ObjectId validation, email normalization, pagination/search caps, comment ownership, closed-ticket assignment 400, rate limiting, `assignedTo` validation, `resolvedAt` handling, combined filters test.
  - **Rejected as factually wrong / scope creep:** removing `assignedTo` (assignment is MVP feature F7 and is already a validated string), removing dashboard breakdowns (MVP feature F9, CSS-only), collapsing tested UI primitives, adding comment moderation, treating CSRF as relevant to bearer tokens, and cutting CI.
- **Outcome:** No code or plan changes needed after verification; the review was logged as an example of why Code0 output must be checked against the repository instead of accepted. Logged in commit for the docs update; existing verification still green (49 backend tests, 25 frontend tests, lint, build).
- **Evidence (screenshot path):** `docs/screenshots/code0-activity.png` (Code0 chat with this prompt/response)

---

## Activity 2 — Database schema and validation review

- **Date / phase:** 2026-12-18 — after models, validators, and backend tests existed
- **Goal:** Review Mongoose models, indexes, and Zod schemas for gaps or inconsistencies before trusting the API tests.
- **Files in context:** `server/src/models/User.js`, `server/src/models/Ticket.js`, `server/src/models/Comment.js`, `server/src/validators/auth.validator.js`, `server/src/validators/ticket.validator.js`, `server/src/validators/comment.validator.js`, `server/src/utils/constants.js`
- **Prompt used:**
  > “Review these CampusFix files for schema and validation issues: `server/src/models/User.js`, `server/src/models/Ticket.js`, `server/src/models/Comment.js`, `server/src/validators/auth.validator.js`, `server/src/validators/ticket.validator.js`, `server/src/validators/comment.validator.js`, `server/src/utils/constants.js`. Act as a code reviewer. Do not edit files. Check: (1) mismatches between Zod and Mongoose rules, (2) missing or wrong indexes, (3) mass-assignment risks, (4) password leakage, (5) any invalid input that could bypass validation. List concrete findings with file and line references. If something is already fine, say so briefly.”
- **Code0 output summary (actual response, condensed):**
  - Reported 19 issues, flagging as critical: mass assignment of `User.role`, `Ticket` server-owned fields, and `Comment` refs; high: password leakage via `.lean()`/`toObject()`, Zod vs Mongoose email regex mismatch; medium: missing indexes on `User.role`, `Ticket.assignedTo`, `Comment.author`, compound category index, password rules only in Zod.
  - Also listed low-priority consistency items: `assignedTo` empty-string handling, server-owned fields absent from Zod schemas, defaults duplicated, and `TICKET_STATUS` vs `TICKET_STATUSES` duplication.
  - Confirmed as already fine: length bounds, enums, `toJSON` transforms, timestamps.
- **What I independently verified:**
  - [x] Ran `npm run lint -w server` — pass.
  - [x] Ran `npm test -w server` — 49 passed.
  - [x] Mass assignment is blocked in practice: Zod objects strip unknown keys; `auth.service.register` destructures only `{ name, email, password }` and creates with `role: 'resident'`; `ticket.service.createTicket` spreads validated data first and then overwrites `createdBy`, `status`, `assignedTo`, `resolvedAt`; `comment.service.addComment` sets `ticket` and `author` itself. Test: “forces role to resident even when the payload asks for admin”.
  - [x] No `.lean()`, `updateOne`, `findOneAndUpdate`, or `$set` usage in `server/src` (grep checked); all writes are `create()` or `save()` on loaded documents. `strict: true` default and `strictQuery: true` (`config/db.js`).
  - [x] Password leakage: `passwordHash` has `select: false`, `User.toJSON` deletes it, and auth responses use `toSafeUser()`; `auth.test.js` asserts `passwordHash` is undefined on register and login responses. No `.lean()` queries exist.
  - [x] Email regex: Zod `.email()` is the stricter gate and is applied on every HTTP register/login request, so the looser Mongoose regex cannot be reached with unvalidated input; seed emails are fixed valid values.
  - [x] `assignedTo` empty string is rejected by Zod (`min(2)`), and controllers only read `req.validated.body`, never raw `req.body`.
  - [x] Indexes in code match PLAN §8: unique email; `Ticket(status, createdAt)`, `Ticket(createdBy, createdAt)`, `Ticket(category)`; `Comment(ticket, createdAt)`. Confirmed no query by `User.role`, `Ticket.assignedTo`, or `Comment.author` exists in the app (the only `assignedTo` use is dashboard counting Open unassigned, covered by the status index on this dataset).
  - [x] `TICKET_STATUS` and `TICKET_STATUSES` were separate literals — accepted as a genuine maintainability nit.
- **What I accepted / changed / rejected, and why:**
  - **Accepted and fixed:** derive `TICKET_STATUSES = Object.values(TICKET_STATUS)` so the status map is the single source of truth (commit `df84c22`); re-ran server lint and all 49 backend tests.
  - **Rejected as already handled:** mass assignment (#4–7, #12–14), password leakage (#15), strict mode/update queries (#16), `assignedTo` empty string (#3).
  - **Rejected as no change needed:** missing indexes (#8–11) — no current query path uses those fields; adding unused indexes is premature for the MVP; noted as future work if staff queues or comment-history search are added. Email regex difference (#1, #17) is harmless because Zod gates all HTTP input; password complexity (#2) is enforced at the only creation path; duplicated defaults (#6, #18) are intentional defence-in-depth and currently consistent.
- **Outcome:** Commit `df84c22` refactors status constants; all other findings verified as already covered or not applicable. Server lint passes; backend tests 49/49.
- **Evidence (screenshot path):** `docs/screenshots/code0-activity-2.png`

---

## Activity 3 — Auth and role-based access control security review

- **Date / phase:** 2026-12-19 — after auth/RBAC code, tests, and deployment existed
- **Goal:** Try to find a bypass of authentication, role checks, or per-ticket ownership.
- **Files in context:** `server/src/middleware/auth.js`, `server/src/middleware/authorize.js`, `server/src/services/auth.service.js`, `server/src/services/ticket.service.js`, `server/src/services/comment.service.js`, `server/src/services/ticketStatus.service.js`, `server/src/routes/ticket.routes.js`, `server/src/routes/auth.routes.js`, `server/tests/auth.test.js`, `server/tests/status.test.js`, `server/tests/tickets.test.js`, `server/tests/comments.test.js`
- **Prompt used:**
  > “Perform a security-focused review of CampusFix authentication and authorization in these files: middleware/auth.js, middleware/authorize.js, services/auth.service.js, services/ticket.service.js, services/comment.service.js, services/ticketStatus.service.js, routes/ticket.routes.js. Try to find bypasses: role escalation during registration, a resident reading/updating/commenting on another resident's ticket, a resident doing an admin-only status transition, forged/expired tokens, deleted-user tokens, mass assignment of createdBy/status/assignedTo/resolvedAt, or leakage of passwordHash. Do not edit files. For each finding give severity, concrete attack steps, and the smallest fix. If a check is already correct, say so.”
- **Code0 output summary (actual response, condensed):**
  - A first attempt on 2026-12-18 produced no review because the OpenRouter free-model quota (50 requests/day) was exhausted; retried in a new chat on 2026-12-19 and received the full review below.
  - Tested seven categories (registration role escalation; resident accessing/commenting on another resident's ticket; resident performing admin-only transitions; forged/expired tokens; deleted-user tokens; mass assignment of `createdBy`/`status`/`assignedTo`/`resolvedAt`; `passwordHash` leakage) plus extras (rate limiting, comment author forgery, same-status transitions, owner-only transitions).
  - Verdict: **all 7 categories not exploitable**, no code changes needed. Cited `registerSchema` stripping unknown keys and `auth.service.js` hard-coding `role: 'resident'`; `canAccessTicket` and `buildScopeFilter`; `ADMIN_ONLY_TRANSITIONS` containing exactly three pairs; `jwt.verify` + error handler mapping `TokenExpiredError`/`JsonWebTokenError` to 401; `User.findById` rejecting deleted users; Zod stripping + service overrides for mass assignment; `select: false` + `toJSON` delete + `toSafeUser` for `passwordHash`.
  - Convention note: Zod `.parse()` strips unknown keys by default (relied on for mass-assignment defence); if unknown keys should be rejected instead, add `.strict()` to each schema.
- **What I independently verified (against the real files and tests):**
  - [x] Ran `npm run lint -w server` — pass.
  - [x] Ran `npm test -w server` — 49 passed (6 files).
  - [x] Registration: `server/src/validators/auth.validator.js` has no `role` field; `auth.service.js` destructures only `{ name, email, password }` and calls `User.create({ ..., role: 'resident' })`. Test: “forces role to resident even when the payload asks for admin”.
  - [x] Cross-resident access: `buildScopeFilter` returns `{ createdBy: user._id }` for residents (`ticket.service.js`); `canAccessTicket` is checked in `getTicketWithComments`, `updateStatus`, `addComment`; tests assert 403 for another resident's ticket/comment and that rejected comments save nothing.
  - [x] Transitions: `ADMIN_ONLY_TRANSITIONS` in `ticketStatus.service.js` contains exactly `Open->In Progress`, `In Progress->Resolved`, `Closed->Open`; the two `Resolved` transitions fall through to the owner-or-admin check. `status.test.js` covers every allowed/disallowed pair by role.
  - [x] Tokens: `middleware/auth.js` calls `jwt.verify` and then `User.findById(payload.sub)` (no `select('+passwordHash')`); `errorHandler.js` maps `JsonWebTokenError` → `401 Invalid token` and `TokenExpiredError` → `401 Session expired, please log in again`. Tests cover missing/malformed/invalid/expired tokens and a token for a deleted user.
  - [x] Mass assignment: `createTicketSchema` lists only the six user fields; `ticket.service.createTicket` spreads validated data first and then overwrites `createdBy`, `status: 'Open'`, `assignedTo: null`, `resolvedAt: null`. Tickets test asserts injected server-owned fields are ignored.
  - [x] `passwordHash`: `select: false` in `User.js`, `toJSON` deletes it, `toSafeUser()` returns only `{ id, name, email, role }`, and every `populate` names explicit fields (`'name email'`, `'name role'`). Auth tests assert `passwordHash` is undefined on register and login responses.
  - [x] Extras: `authLimiter` (20/15 min) is applied to register and login in `auth.routes.js` and skipped in tests; `addComment` sets `author: user._id`; same-status requests are rejected in `assertTransition`.
  - [x] Confirmed one wording slip in Code0's answer: it described register as spreading `{...data, role: 'resident'}`, but the real code lists fields explicitly — same security effect.
- **What I accepted / changed / rejected, and why:**
  - **Accepted (no change required):** the conclusion that all seven bypass classes are already blocked; confirmed line references and tests.
  - **Noted, no change:** the Zod `.strict()` convention suggestion. The current strip + explicit-override pattern is consistent and tested; switching to `.strict()` would change error messages (unknown-key errors) without a security gain. Left as future hardening.
  - **No code changes made** — nothing in the review contradicted the implementation.
- **Outcome:** No files changed. Server lint passes; backend tests 49/49. Existing auth/RBAC code and tests stand as-is.
- **Evidence (screenshot path):** `docs/screenshots/code0-activity-3.png` (successful review session)

---

## Activity 4 — Debugging a real bug

- **Date / phase:** 2026-12-19 — after the frontend was implemented and the React 19 lint fix was applied
- **Goal:** Diagnose a real lint failure (`react-hooks/set-state-in-effect`) and agree on idiomatic data-fetching patterns while keeping the new lint rule enabled.
- **Symptom observed:**
  - `npm run lint -w client` failed with 4 errors (`react-hooks/set-state-in-effect`) in `client/src/context/AuthProvider.jsx`, `client/src/hooks/useTickets.js`, `client/src/pages/DashboardPage.jsx`, and `client/src/pages/TicketDetailPage.jsx` because effects synchronously called state setters (for example `setLoading(true)` / `setError('')`) or called a function that did so.
  - ESLint message: “Calling setState synchronously within an effect can trigger cascading renders.”
- **Files in context:** `client/src/context/AuthProvider.jsx`, `client/src/hooks/useTickets.js`, `client/src/hooks/useDebounce.js`, `client/src/pages/DashboardPage.jsx`, `client/src/pages/TicketDetailPage.jsx`, `client/eslint.config.js`
- **Prompt used:**
  > “`npm run lint -w client` fails in a React 19 app with `react-hooks/set-state-in-effect`: 'Calling setState synchronously within an effect can trigger cascading renders.' It flags effects in client/src/context/AuthProvider.jsx, client/src/hooks/useTickets.js, client/src/pages/DashboardPage.jsx, and client/src/pages/TicketDetailPage.jsx that fetch data and set loading/error state. I want to keep the new rule enabled rather than disable it. Explain the cleanest idiomatic patterns for (a) initial session verification, (b) filter-driven fetch with stale-response protection and retry, (c) dashboard fetch with retry, and (d) ticket detail fetch with a background refresh after mutations. Keep it small and do not edit files.”
- **Fix applied (already in the repo; verified after Code0's answer):**
  - `AuthProvider` verifies the stored token once on mount and only calls setters inside promise callbacks (`then`/`catch`/`finally`); login/register/logout/unauthorized handlers set loading false.
  - `useTickets` tracks a request key plus an attempt counter and derives `loading = result.key !== requestKey`; no setter runs synchronously inside the effect.
  - `DashboardPage` fetches in the effect and only sets state in `.then`/`.catch`; `retryLoad()` sets loading and error in the click handler and increments an attempt counter.
  - `TicketDetailPage` derives loading from `loadedKey !== requestKey`; mutations call `refreshTicket()` from event handlers.
- **Code0 output summary (actual response, condensed):**
  - Identified the shared patterns across the four files: an `ignore` flag in effect cleanup, a request-specific key that changes on retries, and loading/error state derived from that key.
  - (a) AuthProvider: empty dependency array, `ignore` flag, guard every `setState`, lazy initial state from the persisted token — accurate.
  - (b) useTickets: serialise params with `JSON.stringify`, include `requestKey` in the effect dependency list, cleanup sets `ignore`, derive `loading` from key mismatch, `refetch` increments `attempt` — accurate.
  - (c) DashboardPage: described the effect as setting `loading = true` and clearing error on each attempt and resetting in cleanup — **does not match the actual code**; the effect itself calls no state setter on entry, and `retryLoad()` sets `loading = true` and clears error in the event handler (setting loading synchronously in the effect is exactly what the rule forbids).
  - (d) TicketDetailPage: described `reloadToken` as incrementing after successful assign/status and `refreshTicket` re-running through the effect key — **does not match the actual code**; `reloadToken` only increments on error retry (`retryLoad`), and mutations call `refreshTicket()` which fetches directly and sets state outside the key guard.
  - Summary table of reusable idioms (ignore flag, key-based stale-response protection, versioned counter retry, derived loading, refetch after mutations).
- **What I independently verified:**
  - [x] Ran `npm run lint -w client` — pass (rule still enabled in `client/eslint.config.js`).
  - [x] Ran `npm test -w client` — 25 passed (9 files).
  - [x] Read `AuthProvider.jsx` and `useTickets.js` line by line; Code0's (a) and (b) descriptions match the code (`ignore` cleanup, `result.key !== requestKey`, `attempt` counter).
  - [x] Read `DashboardPage.jsx`: the effect only calls setters inside `.then`/`.catch`; `retryLoad()` (event handler) sets `loading = true` and `error = ''`, then increments `attempt`. Code0's (c) description was wrong.
  - [x] Read `TicketDetailPage.jsx`: `requestKey = `${id}|${reloadToken}``; `reloadToken` changes only in `retryLoad()`; `performTransition`, `handleAssignSubmit`, and the initial load use `refreshTicket()` / `fetchTicket(id)` directly. Code0's (d) description was wrong.
  - [x] Confirmed cleanup functions only set `ignore = true` and do not "reset loading/error in cleanup" as the summary claimed.
- **What I accepted / changed / rejected, and why:**
  - **Accepted as accurate and already applied:** the mount/cleanup `ignore` pattern (a), the request-key + attempt + derived-loading pattern (b), and the general principle of keeping the rule enabled and never disabling it.
  - **Rejected as inaccurate:** the (c) claim that the dashboard effect sets `loading = true` on each run (that would reintroduce the lint error), and the (d) claim that mutations drive `reloadToken`/the effect key (`refreshTicket` fetches directly; `reloadToken` is only for retry).
  - **No code changes made** — the implemented patterns already satisfy the rule and match patterns (a) and (b); the discrepancies were in Code0's description, not in the code.
- **Outcome:** No files changed; client lint passes with the rule enabled; frontend tests 25/25. Explanation confirmed against the real hooks/pages.
- **Evidence (screenshot path):** `docs/screenshots/code0-activity-4.png`

---

## Activity 5 — Test generation and gap review

- **Date / phase:** 2026-12-19 — after the backend and frontend suites and deployment existed
- **Goal:** Use Code0 to propose missing edge-case tests, then keep only strong tests and prove they catch regressions.
- **Files in context:** `server/tests/auth.test.js`, `server/tests/tickets.test.js`, `server/tests/status.test.js`, `server/tests/comments.test.js`, `server/tests/dashboard.test.js`, `server/tests/errors.test.js`, `client/src/**/__tests__/*.test.jsx`, `docs/TESTING.md`
- **Prompt used:**
  > “Review the CampusFix test suite for missing high-value edge cases: server/tests/*.test.js and client/src/**/__tests__/*.test.jsx. The backend uses Vitest + Supertest + mongodb-memory-server; the frontend uses Vitest + React Testing Library. Act as a test reviewer. Do not edit files. First map existing coverage. Then list only missing edge cases that meaningfully reduce risk for this RBAC + ticket workflow app, ranked by value. For each, give a one-line test name and what it would assert (response status/body plus database state where relevant). Skip low-value tests like testing framework behaviour or trivial getters.”
- **Code0 output summary (actual response, condensed):**
  - Read all six backend suites, the factories/db helpers, the client test files, route/constants/status-service code, then returned **51 “missing” edge cases** ranked by risk: 33 backend (auth 4, tickets RBAC/state machine 12, search/filter/pagination 5, comments 5, dashboard 3, cross-cutting 4) and 18 frontend (route guards 2, new ticket 4, ticket detail 6, tickets list 6).
  - Top-ranked suggestions: login rate limiting 429, admin-only transition blocks, assignment on wrong status, server ignoring client role claims, consistent validation envelope, comments on Resolved/Closed, concurrent transition safety, frontend transition confirmation/error handling, and filter/search/pagination/clear controls.
  - Several claims did not match the repo: uppercase/lowercase password requirement (schema requires only a letter and a digit), case-insensitive enum inputs (Zod enums are case-sensitive), assignment blocked on Resolved tickets (only Closed is locked), duplicate title unique index (none exists), and admin-only frontend routes (none exist). Many listed cases were already covered (exhaustive transition loop, regex escaping, pagination remainder, comment 404/validation/order, dashboard zero keys/scoping/`unassignedOpen`, etc.). Its concurrency claim (#33) also did not match the implementation (no optimistic locking).
- **What I independently verified:**
  - [x] `npm run lint` — pass (server + client).
  - [x] `npm test -w server` — **57 passed** (6 files), up from 49.
  - [x] `npm test -w client` — **36 passed** (9 files), up from 25.
  - [x] `npm run build` — pass.
  - [x] Mutation check: removed `${TICKET_STATUS.CLOSED}->${TICKET_STATUS.OPEN}` from `ADMIN_ONLY_TRANSITIONS` in `server/src/services/ticketStatus.service.js` → `status.test.js` **2 failed** (pure-function 403 test and the new API resident-block test returned 200 instead of 403) → reverted → all 57 backend tests pass.
- **Tests added / changed (commit `3abb96c`):**
  - **Backend (8 new tests):**
    - Auth: password letter+number rules without requiring uppercase; 429 after 20 auth attempts outside the test env (temporarily sets `NODE_ENV=development`, restores it in `finally`).
    - Tickets: a forged `role: 'admin'` JWT claim is ignored; list stays scoped to the DB user and admin-only assign returns 403.
    - Status: API-level resident blocks for all three admin-only transitions with DB unchanged; malformed ticket id on status PATCH returns 400; admin assignment on a Resolved ticket is allowed (only Closed is locked).
    - Comments: owner and admin can comment on Resolved and Closed tickets; malformed ticket id on comment POST returns 400.
    - Dashboard: added newest-first assertion to the admin `recentTickets` test (5 items, first is `Ticket six`).
  - **Frontend (11 new tests):**
    - `TicketDetailPage`: renders comments with author, Admin badge, and timestamp; resident posts a trimmed comment on a Resolved ticket; Confirm Fix & Close opens confirmation, calls API, refreshes to Closed, and hides controls; failed transition shows error toast and leaves ticket unchanged.
    - `NewTicketPage`: empty required fields show inline errors without calling API; submit is disabled while in flight; 409 general error renders inline without navigating.
    - `TicketsPage`: status filter sends updated API params; search debounces and sends trimmed query; Next requests page 2; Clear resets search + filters + search input.
  - **Real bug caught and fixed:** the Clear-filters test failed because a stale debounced search value re-applied `?q=fan` after clearing. `client/src/pages/TicketsPage.jsx` now applies the debounced query only when `debouncedSearch === searchInput`, so Clear stays cleared. Test passes after the fix.
- **What I accepted / changed / rejected, and why:**
  - **Accepted and added:** #3, #5–7 (API-level in addition to existing pure-function coverage), #12 (corrected to actual allowed behavior), #16, #22–23, #28 (ordering assertion), #31 (status/comments endpoints), #36, #38–41, #43–48, #51.
  - **Already covered — no change:** #1, #8–11 (exhaustive loop in `status.test.js`), #13–14, #17–18, #21, #24–27, #29–30, #34 (redirect covered; `state.from` assertion judged low value), #37, #49–50.
  - **Rejected as inaccurate / not applicable:** #2 (schema does not require uppercase; added a test for the real rule), #4 (no password-change endpoint), #15 (no unique title index), #19–20 (already covered by scoping/filter/limit tests), #32 (enums intentionally case-sensitive), #33 (no concurrency control; two concurrent same-transition requests could both succeed — noted as a limitation, not a regression test), #35 (no admin-only frontend routes), #42 (frontend comment form is role-agnostic; admin comment backend + admin badge rendering covered).
  - **Lesson:** Code0's gap list was useful as a checklist but overstated coverage gaps; each item had to be checked against the actual tests before trusting it.
- **Outcome:** Commit `3abb96c` adds tests for genuine gaps and fixes the clear-filters search bug; `docs/TESTING.md` and README screenshot table updated in the following docs commit. Lint, build, 57 backend tests, and 36 frontend tests pass.
- **Evidence (screenshot path):** `docs/screenshots/code0-activity-5.png`

---

## Log template (for any extra sessions)

```markdown
## Session N — <short title>

- **Date / phase:**
- **Goal:**
- **Files in context:**
- **Prompt(s) used:**
  > <paste the prompt>
- **Code0 output summary:**
- **What I independently verified:**
  - [ ] Reviewed the generated code line by line
  - [ ] Ran tests / commands: <command and result>
  - [ ] Manual check: <what you clicked/called and what happened>
  - [ ] Checked database state / API response: <result>
- **What I accepted, changed, or rejected, and why:**
- **Outcome (files, commit hash, test result):**
- **Evidence (screenshot path):**
- **What I can now explain in my own words:**
```
