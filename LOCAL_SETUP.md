# Smart Doctor Queue — Local Setup Guide

## Prerequisites

- **Node.js** v20+ — https://nodejs.org
- **pnpm** v9+ — `npm install -g pnpm`
- **PostgreSQL** v14+ — https://postgresql.org (or use Docker: see below)

---

## 1 — Clone / unzip the project

```bash
unzip smart-doctor-queue.zip
cd smart-doctor-queue
```

---

## 2 — Set up the database

### Option A — Local PostgreSQL
Create a database and user:
```sql
CREATE DATABASE smartqueue;
CREATE USER smartqueue_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE smartqueue TO smartqueue_user;
```

### Option B — Docker (quickest)
```bash
docker run -d \
  --name smartqueue-db \
  -e POSTGRES_DB=smartqueue \
  -e POSTGRES_USER=smartqueue_user \
  -e POSTGRES_PASSWORD=yourpassword \
  -p 5432:5432 \
  postgres:16
```

---

## 3 — Configure environment variables

Create a `.env` file in the **project root**:
```env
DATABASE_URL=postgresql://smartqueue_user:yourpassword@localhost:5432/smartqueue
SESSION_SECRET=any-long-random-string-at-least-32-chars
NODE_ENV=development
```

> **Tip:** Generate a strong SESSION_SECRET with:
> `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

---

## 4 — Install dependencies

```bash
pnpm install
```

---

## 5 — Push database schema and seed data

```bash
# Push schema to your database
pnpm --filter @workspace/db run push

# Seed with sample doctors, patients, and appointments
pnpm --filter @workspace/scripts run seed
```

---

## 6 — Run the app

Open **two terminals**:

**Terminal 1 — API server** (runs on port 8080):
```bash
pnpm --filter @workspace/api-server run dev
```

**Terminal 2 — Frontend** (runs on port 5173):
```bash
pnpm --filter @workspace/smart-queue run dev
```

Then open **http://localhost:5173** in your browser.

---

## Seed accounts

| Role    | Email                   | Password   |
|---------|-------------------------|------------|
| Admin   | admin@smartqueue.com    | admin123   |
| Patient | alice@example.com       | patient123 |
| Patient | bob@example.com         | patient123 |
| Doctor  | sarah@smartqueue.com    | doctor123  |
| Doctor  | michael@smartqueue.com  | doctor123  |
| Doctor  | priya@smartqueue.com    | doctor123  |

---

## VS Code recommended extensions

- **ESLint** — `dbaeumer.vscode-eslint`
- **Prettier** — `esbenp.prettier-vscode`
- **Tailwind CSS IntelliSense** — `bradlc.vscode-tailwindcss`
- **Drizzle ORM** — `drizzle-team.drizzle-vscode`

---

## Project structure

```
artifacts/
  api-server/        Express 5 REST API
  smart-queue/       React + Vite frontend
lib/
  api-client-react/  Auto-generated React Query hooks
  api-spec/          OpenAPI spec (edit this to change the API)
  db/                Drizzle ORM schema + config
scripts/
  src/seed.ts        Database seeder
```

## Re-running codegen (after editing openapi.yaml)

```bash
pnpm run codegen        # regenerates hooks and Zod schemas
pnpm run typecheck:libs # rebuilds TypeScript declarations
```
