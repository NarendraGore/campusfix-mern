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
