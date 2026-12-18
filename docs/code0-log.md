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
- **Frigga account / organization:** _[fill in your organization name]_
- **Goal:** Confirm Code0 can see this workspace and is ready for development.
- **Test prompt used:**
  > “Confirm you can see this workspace. What files and folders are currently here?”
- **Code0 response summary:** _[paste 1–3 lines of its answer here]_
- **Independent verification:** _[confirm that the files it listed match the real workspace, e.g. `docs/PLAN.md`]_
- **Outcome:** Code0 chat works with OpenRouter; ready for Activity 1.
- **Evidence:** _[optional screenshot path under `docs/screenshots/`]_

---

## Activity 1 — Plan and API contract review

- **Date / phase:** _[fill date]_ — planning (before finalising backend behaviour)
- **Goal:** Have Code0 review `docs/PLAN.md` for missing edge cases, security gaps, and over-engineering before/while implementing the plan.
- **Files in context:** `docs/PLAN.md` (sections 3, 6, 8, 9, 10, 12, 17)
- **Prompt to use:**
  > “Read `docs/PLAN.md` for the CampusFix MERN project. Act as a senior full-stack reviewer. 1) Summarize the planned data model, status transition rules, and API endpoints. 2) Identify missing edge cases or security risks. 3) Point out anything over-engineered for a 72-hour internship assessment. Do not write code or edit files. Cite section numbers. Ask clarifying questions if needed.”
- **How to verify its summary (do this yourself before logging):**
  - Data model: `User` (name, unique lowercase email, passwordHash `select:false`, role resident/admin), `Ticket` (title, description, category, priority, hostelBlock, roomNumber, status, createdBy, assignedTo, resolvedAt), `Comment` (ticket, author, message).
  - Transitions: `Open → In Progress` (admin); `In Progress → Resolved` (admin); `Resolved → Closed` or `Resolved → In Progress` (owner or admin); `Closed → Open` (admin). All others invalid.
  - Endpoints: `/api/health`, `/api/auth/register|login|me`, `/api/tickets` GET/POST, `/api/tickets/:id`, `PATCH /api/tickets/:id/status`, `PATCH /api/tickets/:id/assign` (admin), `POST /api/tickets/:id/comments`, `GET /api/dashboard/stats`.
  - Security: forced resident role on register, password never returned, JWT verification + user reload, ownership/role checks enforced in services, Zod validation, regex escaping for search, rate limits, JSON body limit, CORS allow-list.
  - Over-engineering check: anything Code0 proposes that adds staff accounts, notifications, file uploads, or real-time sockets should be rejected for this 72-hour scope.
- **Code0 output summary:** _[paste its summary and main findings, trimmed to 5–10 lines]_
- **What I independently verified:** _[which findings you checked against the plan/code and which commands you ran]_
- **What I accepted / rejected, and why:** _[list each finding: accepted → change made; rejected → reason]_
- **Outcome (files, commit hash, test result):** _[e.g. “No plan change needed; confirmed rules match sections 9.3/10.3” or “Updated docs/PLAN.md section … in commit …”]_
- **Evidence (screenshot path):** _[optional]_

---

## Activity 2 — Database schema and validation review

- **Date / phase:** _[fill date]_ — after models and validators existed
- **Goal:** Review Mongoose models, indexes, and Zod schemas for gaps or inconsistencies before trusting the API tests.
- **Files in context:** `server/src/models/User.js`, `server/src/models/Ticket.js`, `server/src/models/Comment.js`, `server/src/validators/auth.validator.js`, `server/src/validators/ticket.validator.js`, `server/src/validators/comment.validator.js`, `server/src/utils/constants.js`
- **Prompt to use:**
  > “Review these CampusFix files for schema and validation issues: `server/src/models/User.js`, `server/src/models/Ticket.js`, `server/src/models/Comment.js`, `server/src/validators/auth.validator.js`, `server/src/validators/ticket.validator.js`, `server/src/validators/comment.validator.js`, `server/src/utils/constants.js`. Act as a code reviewer. Do not edit files. Check: (1) mismatches between Zod and Mongoose rules, (2) missing or wrong indexes, (3) mass-assignment risks, (4) password leakage, (5) any invalid input that could bypass validation. List concrete findings with file and line references. If something is already fine, say so briefly.”
- **Things to check yourself:**
  - Registration validator has no `role` field, and `auth.service.js` hard-codes `role: 'resident'`; payload `role: 'admin'` is ignored (tested in `server/tests/auth.test.js`).
  - Zod length/enum bounds match Mongoose length/enum bounds for title, description, message, name, email, password, block, room, category, priority, status.
  - `passwordHash` has `select: false` and `User.toJSON` deletes it; responses return `toSafeUser()`.
  - Indexes: unique email; `Ticket(status, createdAt)`, `Ticket(createdBy, createdAt)`, `Ticket(category)`, `Comment(ticket, createdAt)`.
  - `assignedTo` allows string or null; closed ticket assignment blocked in service.
- **Code0 output summary:** _[paste summary]_
- **What I independently verified:**
  - [ ] Ran `npm run lint -w server`
  - [ ] Ran `npm test -w server` (validation/error/auth suites)
  - [ ] Confirmed models build indexes and invalid enum/short strings return `400`
  - [ ] Checked database state after rejected requests (nothing saved)
- **What I accepted / changed / rejected, and why:** _[list each]_
- **Outcome (files, commit hash, test result):** _[fill]_
- **Evidence (screenshot path):** _[optional]_

---

## Activity 3 — Auth and role-based access control security review

- **Date / phase:** _[fill date]_ — after auth/RBAC code and tests existed
- **Goal:** Try to find a bypass of authentication, role checks, or per-ticket ownership.
- **Files in context:** `server/src/middleware/auth.js`, `server/src/middleware/authorize.js`, `server/src/services/auth.service.js`, `server/src/services/ticket.service.js`, `server/src/services/comment.service.js`, `server/src/services/ticketStatus.service.js`, `server/src/routes/ticket.routes.js`, `server/tests/auth.test.js`, `server/tests/status.test.js`, `server/tests/tickets.test.js`, `server/tests/comments.test.js`
- **Prompt to use:**
  > “Perform a security-focused review of CampusFix authentication and authorization in these files: middleware/auth.js, middleware/authorize.js, services/auth.service.js, services/ticket.service.js, services/comment.service.js, services/ticketStatus.service.js, routes/ticket.routes.js. Try to find bypasses: role escalation during registration, a resident reading/updating/commenting on another resident's ticket, a resident doing an admin-only status transition, forged/expired tokens, deleted-user tokens, mass assignment of createdBy/status/assignedTo/resolvedAt, or leakage of passwordHash. Do not edit files. For each finding give severity, concrete attack steps, and the smallest fix. If a check is already correct, say so.”
- **How to verify claims yourself:**
  - Run `npm test -w server` and look at: register with `role: 'admin'` still resident; duplicate email 409; `/me` missing/invalid/expired/deleted user 401; resident list only own tickets; resident GET another ticket 403; non-owner comment 403; resident admin-only transitions 403; admin-only assign route 403 for residents; create ticket ignores injected `createdBy`, `status`, `assignedTo`, `resolvedAt`; responses never contain `passwordHash`.
  - Optional manual check with curl/Postman if you want live evidence.
- **Code0 output summary:** _[paste summary]_
- **What I independently verified:** _[which attacks you tried, command results]_
- **What I accepted / changed / rejected, and why:** _[list each]_
- **Outcome (files, commit hash, test result):** _[fill]_
- **Evidence (screenshot path):** _[optional]_

---

## Activity 4 — Debugging a real bug

Use **one** of the real issues encountered while building this project. Two genuine candidates:

### Candidate A — Windows `mongodb-memory-server` binary would not start

- **Symptom observed:**
  - `server/tests` failed with `UnexpectedCloseError: Instance closed unexpectedly with code "3221225785" and signal "null"` and a hint about `vc_redist`.
  - Running the downloaded binary directly (`node_modules/.cache/mongodb-memory-server/mongod-x64-win32-8.3.16.exe --version`) exited with code `-1073741511` (`0xC0000139`, entry point not found) on this machine, even though `vcruntime140*.dll` / `msvcp140*.dll` were present.
- **Files in context:** `server/tests/setup.js`, `server/tests/helpers/db.js`, `server/vitest.config.js`, `server/.env.example`
- **Prompt to use:**
  > “On Windows, `mongodb-memory-server` fails to start the in-memory MongoDB. The error is `UnexpectedCloseError: Instance closed unexpectedly with code "3221225785" and signal "null"` with a message about vc_redist. Running the downloaded `mongod-x64-win32-8.3.16.exe --version` exits with code -1073741511 while `vcruntime140.dll`, `vcruntime140_1.dll`, and `msvcp140.dll` exist in System32. Node is v26.13.1 and `mongodb-memory-server` is 12.0.0. Explain the most likely root causes, how to confirm each, and the smallest workaround so tests can run. Also suggest a fallback that uses a separate Atlas database if the binary still won't run. Do not edit files.”
- **Fix applied (verify it yourself after Code0's answer):**
  - `server/tests/setup.js` pins `MONGOMS_VERSION=7.0.14` unless overridden (newer 8.3 binary failed on this Windows machine).
  - `server/tests/helpers/db.js` supports `TEST_MONGO_URI` as a fallback, but refuses to run unless the database name is exactly `campusfix_test`.
  - `server/.env.example` documents the optional `TEST_MONGO_URI`.
- **How to verify the fix:**
  ```bash
  npm test -w server
  ```
  and, for the fallback, set `TEST_MONGO_URI` to a `campusfix_test` database and confirm the safety guard rejects any other database name.
- **Code0 output summary:** _[paste summary]_
- **What I independently verified:** _[reproduced failure before, confirmed test run after; include exact error if different]_
- **What I accepted / changed / rejected, and why:** _[fill]_
- **Outcome (files, commit hash, test result):** _[fill]_
- **Evidence (screenshot path):** _[optional]_

### Candidate B — React data-fetching effects failed the new `react-hooks/set-state-in-effect` lint rule

- **Symptom observed:**
  - `npm run lint -w client` failed with 4 errors (`react-hooks/set-state-in-effect`) in `AuthProvider.jsx`, `hooks/useTickets.js`, `DashboardPage.jsx`, and `TicketDetailPage.jsx` because effects synchronously called state setters (e.g. `setLoading(true)`, `setError('')`) or called a function that did so.
- **Files in context:** `client/src/context/AuthProvider.jsx`, `client/src/hooks/useTickets.js`, `client/src/hooks/useDebounce.js`, `client/src/pages/DashboardPage.jsx`, `client/src/pages/TicketDetailPage.jsx`, `client/eslint.config.js`
- **Prompt to use:**
  > “`npm run lint -w client` fails in a React 19 app with `react-hooks/set-state-in-effect`: 'Calling setState synchronously within an effect can trigger cascading renders.' It flags effects in `client/src/context/AuthProvider.jsx`, `client/src/hooks/useTickets.js`, `client/src/pages/DashboardPage.jsx`, and `client/src/pages/TicketDetailPage.jsx` that fetch data and set loading/error state. I want to keep the new rule enabled rather than disable it. Explain the cleanest idiomatic patterns for (a) initial session verification, (b) filter-driven fetch with stale-response protection and retry, (c) dashboard fetch with retry, and (d) ticket detail fetch with a background refresh after mutations. Keep it small and do not edit files.”
- **Fix applied:**
  - `AuthProvider` verifies the stored token once on mount and only calls setters inside promise callbacks; login/register/logout/unauthorized handlers set loading false.
  - `useTickets` tracks a request key plus attempt counter and derives `loading = result.key !== requestKey`; no setter runs synchronously in the effect.
  - `DashboardPage` fetches in the effect and only sets state in `.then/.catch`; `retryLoad()` sets loading in the click handler and increments an attempt counter.
  - `TicketDetailPage` derives loading from `loadedKey !== requestKey`; mutations call `refreshTicket()` from event handlers.
- **How to verify:** `npm run lint -w client` passes and `npm test -w client` passes (25 tests).
- **Code0 output summary:** _[paste summary]_
- **What I independently verified:** _[lint before/after, test run]_
- **What I accepted / changed / rejected, and why:** _[fill]_
- **Outcome (files, commit hash, test result):** _[fill]_
- **Evidence (screenshot path):** _[optional]_

---

## Activity 5 — Test generation and gap review

- **Date / phase:** _[fill date]_ — after backend and frontend tests existed
- **Goal:** Use Code0 to propose missing edge-case tests, then keep only strong tests and prove they catch regressions.
- **Files in context:** `server/tests/auth.test.js`, `server/tests/tickets.test.js`, `server/tests/status.test.js`, `server/tests/comments.test.js`, `server/tests/dashboard.test.js`, `server/tests/errors.test.js`, `client/src/**/__tests__/*.test.jsx`, `docs/TESTING.md`
- **Prompt to use:**
  > “Review the CampusFix test suite for missing high-value edge cases: server/tests/*.test.js and client/src/**/__tests__/*.test.jsx. The backend uses Vitest + Supertest + mongodb-memory-server; the frontend uses Vitest + React Testing Library. Act as a test reviewer. Do not edit files. First map existing coverage. Then list only missing edge cases that meaningfully reduce risk for this RBAC + ticket workflow app, ranked by value. For each, give a one-line test name and what it would assert (response status/body plus database state where relevant). Skip low-value tests like testing framework behaviour or trivial getters.”
- **Tests already added during the build (verify they exist and pass):**
  - Backend: regex metacharacter search does not crash; role escalation via register payload is ignored; duplicate email case-insensitive 409; resident vs admin list scoping; pagination metadata; admin-only transitions exhaustive table; owner-only close/reopen; non-owner 403 leaves DB unchanged; closed ticket assignment rejected; comments chronological; dashboard zero keys and `unassignedOpen`; malformed JSON 400; oversized body 413.
  - Frontend: validation-only submit does not call API; API 401 and field errors display; protected/public redirects; chips for every status/priority; ticket card link/meta; list loading/empty/error+retry; new-ticket navigation; status controls per role/status; resident resolved-ticket confirm dialog and reopen refresh; admin assignment call.
- **What to do with Code0's list:**
  - Add any genuinely valuable missing test yourself.
  - Do a quick mutation check on one important rule (for example temporarily change `ADMIN_ONLY_TRANSITIONS` or bypass `isTicketOwner`) to confirm the relevant test fails, then revert.
- **Code0 output summary:** _[paste summary/list]_
- **What I independently verified:**
  - [ ] Ran `npm test -w server` and `npm test -w client`
  - [ ] Added/rejected each suggested case and why
  - [ ] Mutation check: <which rule was broken> → <which test failed> → reverted
- **What I accepted / changed / rejected, and why:** _[list]_
- **Outcome (files, commit hash, test result):** _[fill]_
- **Evidence (screenshot path):** _[optional]_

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
