# Smart Doctor Queue

A full-stack doctor queue and appointment management system for clinics. Patients can book appointments and track live queue status, doctors can manage appointments and token flow, and admins can manage users, doctors, and analytics.

## Demo

[Watch the demo video](assets/smart-doctor-queue-demo.mp4)

## Features

- Patient registration and login
- Role-based dashboards for patients, doctors, and admins
- Appointment booking with doctor availability
- Live queue/token tracking with wait-time estimation
- Doctor queue controls for status updates and delays
- Patient notifications
- Admin analytics and user management
- Type-safe API contracts using OpenAPI, Orval, and Zod

## Tech Stack

**Frontend**
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Radix UI / shadcn-style components
- Wouter for routing
- TanStack React Query for API state
- React Hook Form and Zod for forms and validation

**Backend**
- Node.js
- Express 5
- TypeScript
- Express Session for authentication
- bcryptjs for password hashing
- Pino for logging

**Database and API**
- PostgreSQL
- Drizzle ORM
- Drizzle Kit
- OpenAPI
- Orval-generated React Query hooks
- Zod-generated validation schemas

**Tooling**
- pnpm workspace monorepo
- TypeScript project references
- esbuild
- Prettier

## Project Structure

```text
artifacts/
  api-server/        Express REST API server
  smart-queue/       React + Vite frontend app
  mockup-sandbox/    UI/mockup sandbox

lib/
  api-client-react/  Generated React Query API client
  api-spec/          OpenAPI specification
  api-zod/           Generated Zod schemas
  db/                Drizzle ORM database schema and config

scripts/
  src/seed.ts        Database seed script
```

## Prerequisites

- Node.js v20+
- pnpm v9+
- PostgreSQL v14+

Install pnpm if needed:

```bash
npm install -g pnpm
```

## Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://smartqueue_user:yourpassword@localhost:5432/smartqueue
SESSION_SECRET=replace-with-a-long-random-secret
NODE_ENV=development
```

You can generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE smartqueue;
CREATE USER smartqueue_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE smartqueue TO smartqueue_user;
```

Or run PostgreSQL with Docker:

```bash
docker run -d \
  --name smartqueue-db \
  -e POSTGRES_DB=smartqueue \
  -e POSTGRES_USER=smartqueue_user \
  -e POSTGRES_PASSWORD=yourpassword \
  -p 5432:5432 \
  postgres:16
```

## Installation

```bash
pnpm install
```

Push the database schema:

```bash
pnpm --filter @workspace/db run push
```

Seed sample data:

```bash
pnpm --filter @workspace/scripts run seed
```

## Run Locally

Start the API server:

```bash
pnpm --filter @workspace/api-server run dev
```

The API runs on:

```text
http://localhost:8080
```

Start the frontend in another terminal:

```bash
pnpm --filter @workspace/smart-queue run dev
```

The frontend runs on:

```text
http://localhost:5173
```

## Seed Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@smartqueue.com | admin123 |
| Patient | alice@example.com | patient123 |
| Patient | bob@example.com | patient123 |
| Doctor | sarah@smartqueue.com | doctor123 |
| Doctor | michael@smartqueue.com | doctor123 |
| Doctor | priya@smartqueue.com | doctor123 |

## Useful Scripts

Run full type checking:

```bash
pnpm run typecheck
```

Build all packages:

```bash
pnpm run build
```

Run API typecheck:

```bash
pnpm --filter @workspace/api-server run typecheck
```

Run frontend typecheck:

```bash
pnpm --filter @workspace/smart-queue run typecheck
```

## API Code Generation

The OpenAPI file is located at:

```text
lib/api-spec/openapi.yaml
```

After changing the OpenAPI spec, regenerate the API client and Zod schemas:

```bash
pnpm --filter @workspace/api-spec run codegen
```

This updates:

- `lib/api-client-react`
- `lib/api-zod`

## Authentication and Roles

The app uses session-based authentication with secure password hashing. Users are assigned one of three roles:

- `patient`
- `doctor`
- `admin`

Each role has protected frontend routes and backend API access rules.

## Author

Himagiri Siddesh
