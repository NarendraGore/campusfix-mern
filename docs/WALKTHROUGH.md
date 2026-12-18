# CampusFix — Code Walkthrough

This is the “explain every part” guide. Read it top to bottom before the interview; each section maps to real files in the repository.

## 1. The problem and the model

CampusFix tracks maintenance requests in a hostel/campus.

- A **resident** reports a ticket and can follow its progress.
- An **admin** sees every ticket, assigns staff, and moves tickets through the workflow.
- A **ticket** belongs to one resident (`createdBy`), has a category, priority, location, status, optional assignee, and optional `resolvedAt`.
- A **comment** belongs to a ticket and an author.

Why this model: it is small enough to finish in 72 hours, but it has real permission boundaries (ownership + role), a state machine, filtering/pagination, and an audit-friendly timeline via comments.

## 2. Repository layout

```text
client/                     React SPA
  src/api/                  Axios instance + endpoint functions
  src/components/           reusable UI and route guards
  src/context/              auth context/provider
  src/hooks/                useAuth, useTickets, useDebounce
  src/pages/                route-level pages
  src/utils/                constants, validation, formatting, error helpers
  src/test/                 Vitest setup and render helpers
server/                     Express API
  src/config/               env validation + Mongo connection
  src/models/               User, Ticket, Comment
  src/validators/           Zod request schemas
  src/middleware/           auth, role check, validation, 404, errors
  src/services/             business rules (auth, tickets, status, comments, dashboard)
  src/controllers/          HTTP ↔ service translation
  src/routes/               route declarations
  src/scripts/seed.js       demo data
  tests/                    integration + unit tests
docs/                       plan, testing guide, Code0 log, screenshots
```

## 3. Request lifecycle

Example: `PATCH /api/tickets/:id/status`

1. `app.js` applies helmet, CORS, JSON parsing, rate limiting.
2. `routes/index.js` mounts `/api/tickets`.
3. `ticket.routes.js` runs `auth` → `validate({ params, body })`.
4. `auth` verifies the Bearer JWT, loads the user from MongoDB, attaches `req.user`.
5. `validate` parses params/body with Zod and stores the result in `req.validated`.
6. `ticket.controller.js` calls `ticket.service.updateStatus`.
7. The service loads the ticket, checks access (`admin` or owner), then calls `assertTransition`.
8. `ticketStatus.service.js` checks the transition table and whether the transition is admin-only.
9. The service saves the ticket, updates `resolvedAt`, populates `createdBy`, returns it.
10. The controller sends `{ success: true, data: ticket }`.
11. Any thrown `ApiError` goes to `errorHandler`, which returns a consistent error envelope.

## 4. Authentication and authorization

- Registration always stores `role: 'resident'`. Even if the request body contains `role: 'admin'`, the service ignores it. Admins are created only by `server/src/scripts/seed.js`.
- Passwords are hashed with bcrypt. `passwordHash` has `select: false`, so it is not returned by normal queries.
- Login returns a JWT signed with `JWT_SECRET`; the payload contains `sub` (user id) and an expiry.
- `auth` middleware accepts only `Authorization: Bearer <token>`, verifies it, and reloads the user. A deleted user's token stops working.
- `requireRole('admin')` protects admin-only routes. The service layer also checks admin for assignment (defence in depth).
- Residents can only list/read/comment on their own tickets. Admins can access all tickets.

**Why reload the user on every request?** It makes role changes and account deletion take effect immediately, at the cost of one indexed lookup.

## 5. The status state machine

`server/src/services/ticketStatus.service.js` defines:

```text
Open         -> In Progress            (admin only)
In Progress  -> Resolved               (admin only)
Resolved     -> Closed                 (owner or admin)
Resolved     -> In Progress            (owner or admin)
Closed       -> Open                   (admin only)
```

Rules:

- Any other pair is a `400`.
- Same-status changes are `400`.
- `ADMIN_ONLY_TRANSITIONS` blocks residents from starting/resolving/reopening closed tickets.
- `resolvedAt` is set when the ticket becomes `Resolved`; it is cleared when the ticket goes back to `In Progress` or `Open`.
- Closing keeps `resolvedAt` as the historical resolution time.

The frontend only renders allowed buttons (`client/src/utils/ticketPermissions.js`), but the backend is the source of truth.

## 6. Validation and errors

- Zod validates request bodies, query strings, and route params (`server/src/validators`).
- Mongoose validates at the schema level as a second line of defence.
- `errorHandler` maps:
  - Zod errors → `400 Validation failed` with a field map.
  - Mongoose validation → `400 Validation failed` with a field map.
  - Cast errors → `400 Invalid identifier`.
  - Duplicate key → `409 Email is already registered`.
  - JWT errors → `401`.
  - Malformed JSON → `400`.
  - Oversized body → `413`.
- Every response follows `{ success, message?, data?, meta?, errors? }`.

**Why both Zod and Mongoose?** Zod gives clean, early API errors; Mongoose protects data written by scripts or future code paths.

## 7. Search, filtering, and pagination

`ticket.service.listTickets`:

- Starts with a scope filter: `{}` for admins, `{ createdBy: user._id }` for residents.
- Adds `status`, `category`, and `priority` filters when present.
- Uses `escapeRegex(q)` before building a case-insensitive `RegExp` for title/description. This prevents user input like `([` from crashing the query or changing its meaning.
- Sorts by `createdAt: -1, _id: -1` for stable ordering.
- Uses `skip`/`limit` and returns `meta: { page, limit, total, totalPages }`.

The frontend stores filters in URL search params so refresh/back/forward and shared links keep the same view. The search box is debounced 300 ms before updating the URL.

## 8. Dashboard

`dashboard.service.getStats` runs five queries in parallel:

- ticket counts grouped by status, category, and priority (MongoDB aggregation),
- the five most recent tickets,
- the number of open, unassigned tickets.

The same resident/admin scope is applied. Missing groups are filled with zero so the UI never has to guard every key.

## 9. Frontend architecture

- `main.jsx` mounts `BrowserRouter`, `AuthProvider`, and `Toaster`.
- `AuthProvider` reads `campusfix_token` from `localStorage`, verifies it with `GET /auth/me` on first load, and exposes `login`, `register`, `logout`, `user`, `isLoading`, `isAuthenticated`.
- `axios.js` attaches the token to every request. A `401` on a non-auth endpoint clears the token and emits `auth:unauthorized`; the provider reacts and the route guards redirect to `/login`.
- `ProtectedRoute` shows a full-page loader while the session is being checked, then redirects unauthenticated users to `/login` (preserving the intended path).
- `PublicRoute` redirects logged-in users away from `/login` and `/register`.
- `useTickets` keeps a request key. When filters change, the old response is ignored and `loading` is derived by comparing the key, so stale responses cannot overwrite fresh ones.
- Pages handle four states: loading, error (with retry), empty (with a call to action), and success.
- `ConfirmDialog` is used before closing or reopening a ticket because those actions change the workflow in a way that is hard to undo.

## 10. Design decisions and trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| JWT in `localStorage` | Simple for a demo, works with a separate API origin | Vulnerable to XSS; production would prefer httpOnly cookies + CSRF protection |
| Staff assignee is a free-text name | The assessment only requires residents/admins; a full staff directory would add scope | No staff accounts, no assignment notifications |
| Status transition table in code | Explicit, testable, easy to explain | Adding a new status requires a code change and tests |
| Two validation layers | Clear API errors + database safety | Some duplication between Zod and Mongoose rules |
| URL-based filters | Shareable/refresh-safe | Slightly more code than local component state |
| Tailwind utility classes | Fast, consistent UI without a design system dependency | Long class strings in components |

## 11. Likely interview questions

**Why Express 5?** Native async error forwarding means controllers can be `async` without `try/catch` wrappers; rejected promises reach the error middleware.

**Why not put business logic in controllers?** Controllers stay thin and services can be unit-tested without HTTP. The status transition function is a pure function, tested exhaustively.

**How do you stop a resident from reading another resident's ticket?** The list query is scoped by `createdBy`; detail/comment/status services call `canAccessTicket`, which allows admins or the owner, otherwise throws `403`.

**What happens if two admins change the status at the same time?** The service reads the current status and validates the transition before saving. This is not a full optimistic-locking implementation; a production system could add a version field or conditional update. For this assessment the race window is acceptable and documented as a limitation.

**Why is `resolvedAt` cleared on reopen?** It represents the current resolution, not a permanent audit log. Comments provide the historical timeline. A future `TicketEvent` collection could store every transition.

**How are regex injection and ReDoS handled?** User input is escaped with `escapeRegex` and query length is capped at 100 characters.

**Why `select: false` on `passwordHash`?** It prevents accidental leakage in any query that returns a user; login explicitly selects it.

**How would you scale the list endpoint?** Add compound indexes for the common filter combinations, use cursor pagination for large collections, and cache dashboard aggregates if needed.

## 12. What to say if asked “what did AI do?”

Be precise: Code0 was used for specific review/debug/test tasks, and every suggestion was checked against the code and tests. The final decisions, schema, workflow, and verification were yours. The log in `docs/code0-log.md` is the evidence; each entry records the prompt, what was accepted/rejected, and how it was verified.
