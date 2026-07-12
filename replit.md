# Smart Doctor Queue & Appointment Management System

A full-stack web app that lets patients track live queue status and book appointments, doctors manage their queue, and admins view analytics.

## Stack
- **Frontend:** React + Vite + TailwindCSS + shadcn/ui (`artifacts/smart-queue`)
- **Backend:** Express 5 + PostgreSQL + Drizzle ORM (`artifacts/api-server`)
- **Auth:** Session-based with `bcryptjs`, `express-session`
- **Real-time:** React Query polling every 10 seconds

## Folder map
```
artifacts/
  api-server/        Express API — routes, middlewares, build
  smart-queue/       React frontend — pages, components, hooks
lib/
  api-client-react/  Generated React Query hooks (Orval)
  api-zod/           Generated Zod schemas (Orval)
  api-spec/          OpenAPI spec (source of truth for codegen)
  db/                Drizzle schema + migrations
scripts/
  src/seed.ts        Database seed script
```

## Workflows
- `artifacts/api-server: API Server` — builds and runs the Express server on port 8080
- `artifacts/smart-queue: web` — runs the Vite dev server

## Seed accounts
| Role    | Email                     | Password    |
|---------|---------------------------|-------------|
| Admin   | admin@smartqueue.com      | admin123    |
| Patient | alice@example.com         | patient123  |
| Patient | bob@example.com           | patient123  |
| Doctor  | sarah@smartqueue.com      | doctor123   |
| Doctor  | michael@smartqueue.com    | doctor123   |
| Doctor  | priya@smartqueue.com      | doctor123   |

## Codegen
After changing `lib/api-spec/openapi.yaml`, run:
```bash
pnpm run codegen
```
Then rebuild libs:
```bash
pnpm run typecheck:libs
```

## User preferences
- Email/password auth with 3 roles: patient, doctor, admin
- No Clerk/Replit Auth
- Polling (not WebSockets) for real-time queue updates
