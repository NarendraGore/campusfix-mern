# CampusFix

CampusFix is a full-stack **MERN** application that lets hostel and campus residents report maintenance issues as tickets, and lets administrators assign staff, track progress, and resolve them.

> **Status:** Under active development for the Frigga Cloud Software Developer Intern assessment.

## Live demo

Coming soon.

## Features (planned MVP)

- Register/login with JWT authentication
- Resident and admin roles with backend-enforced permissions
- Create maintenance tickets with category, priority, location, and description
- Role-scoped ticket list with search, filters, and pagination
- Ticket detail with comments
- Controlled status workflow: `Open → In Progress → Resolved → Closed`
- Admin assignment and dashboard statistics
- Validation, centralized error handling, and automated tests

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Axios, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT, bcrypt |
| Validation | Zod, Mongoose validators |
| Testing | Vitest, Supertest, MongoDB Memory Server, React Testing Library |
| Deployment | Render (API), Vercel (client) |

## Project structure

```text
campusfix-mern/
├── client/          # React frontend
├── server/          # Express API
├── docs/            # Plan, testing notes, Code0 log, screenshots
└── package.json     # npm workspaces and root scripts
```

## Getting started

Instructions will be completed as the application is built.

```bash
npm install
npm run dev
```

## Documentation

- [Implementation plan](docs/PLAN.md)
- [Code0 development log](docs/code0-log.md)
