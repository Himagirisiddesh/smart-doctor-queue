<div align="center">

# 🩺 Smart Doctor Queue

**A full-stack doctor queue and appointment management system for clinics.**

Patients book appointments and track live queue status. Doctors manage their queue and token flow. Admins oversee users, doctors, and analytics — all in one type-safe, end-to-end application.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-v20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-black?logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-v14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Drizzle ORM](https://img.shields.io/badge/ORM-Drizzle-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)

</div>

---

## 🎬 Demo

📺 **[Watch the demo video](#)** *(replace `#` with your video link)*

## 📖 Overview

Smart Doctor Queue replaces the clipboard-and-waiting-room experience with a live, role-aware system. Patients see exactly where they stand in line, doctors control the pace of their own queue, and admins get a full operational view — all built on a fully type-safe API contract shared between frontend and backend.

## ✨ Features

| Category | Details |
|---|---|
| 👤 **Patient Accounts** | Registration, login, and appointment booking |
| 🗂️ **Role-Based Dashboards** | Dedicated views for patients, doctors, and admins |
| 📅 **Appointment Booking** | Book against real doctor availability |
| ⏱️ **Live Queue Tracking** | Real-time token status with wait-time estimation |
| 🩺 **Doctor Queue Controls** | Update status, manage delays, control flow |
| 🔔 **Notifications** | Patients stay informed as their turn approaches |
| 📊 **Admin Analytics** | User management and operational insights |
| 🔒 **Type-Safe Contracts** | End-to-end safety via OpenAPI, Orval, and Zod |

## 🧩 Tech Stack

<table>
<tr>
<td valign="top" width="50%">

**Frontend**
- React 19 + TypeScript
- Vite
- Tailwind CSS
- Radix UI / shadcn-style components
- Wouter (routing)
- TanStack React Query
- React Hook Form + Zod

</td>
<td valign="top" width="50%">

**Backend**
- Node.js + Express 5 + TypeScript
- Express Session (authentication)
- bcryptjs (password hashing)
- Pino (logging)

</td>
</tr>
<tr>
<td valign="top">

**Database & API**
- PostgreSQL
- Drizzle ORM + Drizzle Kit
- OpenAPI spec
- Orval-generated React Query hooks
- Zod-generated validation schemas

</td>
<td valign="top">

**Tooling**
- pnpm workspace monorepo
- TypeScript project references
- esbuild
- Prettier

</td>
</tr>
</table>

## 🏗️ Project Structure

```
artifacts/
  api-server/        Express REST API server
  smart-queue/        React + Vite frontend app
  mockup-sandbox/      UI/mockup sandbox

lib/
  api-client-react/  Generated React Query API client
  api-spec/          OpenAPI specification
  api-zod/           Generated Zod schemas

scripts/
  src/seed.ts        Database seed script
```

## 🚀 Getting Started

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | v20+ |
| pnpm | v9+ |
| PostgreSQL | v14+ |

```bash
npm install -g pnpm
```

### 1 · Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://smartqueue_user:yourpassword@localhost:5432/smartqueue
SESSION_SECRET=replace-with-a-long-random-secret
NODE_ENV=development
```

Generate a session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2 · Database Setup

**Option A — local PostgreSQL:**

```sql
CREATE DATABASE smartqueue;
CREATE USER smartqueue_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE smartqueue TO smartqueue_user;
```

**Option B — Docker:**

```bash
docker run -d \
  --name smartqueue-db \
  -e POSTGRES_DB=smartqueue \
  -e POSTGRES_USER=smartqueue_user \
  -e POSTGRES_PASSWORD=yourpassword \
  -p 5432:5432 \
  postgres:16
```

### 3 · Install & Seed

```bash
pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/scripts run seed
```

### 4 · Run Locally

```bash
# Terminal 1 — API server
pnpm --filter @workspace/api-server run dev
# → http://localhost:8080

# Terminal 2 — Frontend
pnpm --filter @workspace/smart-queue run dev
# → http://localhost:5173
```

## 🔑 Seed Accounts

| Role | Email | Password |
|---|---|---|
| 👑 Admin | `admin@smartqueue.com` | `admin123` |
| 🧑 Patient | `alice@example.com` | `patient123` |
| 🧑 Patient | `bob@example.com` | `patient123` |
| 🩺 Doctor | `sarah@smartqueue.com` | `doctor123` |
| 🩺 Doctor | `michael@smartqueue.com` | `doctor123` |
| 🩺 Doctor | `priya@smartqueue.com` | `doctor123` |

## 🛠️ Useful Scripts

| Command | Description |
|---|---|
| `pnpm run typecheck` | Full type check across the monorepo |
| `pnpm run build` | Build all packages |
| `pnpm --filter @workspace/api-server run typecheck` | Type check the API only |
| `pnpm --filter @workspace/smart-queue run typecheck` | Type check the frontend only |

## 🔄 API Code Generation

The OpenAPI spec lives at [`lib/api-spec/openapi.yaml`](lib/api-spec/openapi.yaml).

After editing it, regenerate the client and validation schemas:

```bash
pnpm --filter @workspace/api-spec run codegen
```

This updates:
- `lib/api-client-react`
- `lib/api-zod`

## 🔐 Authentication & Roles

The app uses **session-based authentication** with secure password hashing (`bcryptjs`). Every user is assigned exactly one role:

- `patient`
- `doctor`
- `admin`

Each role has its own protected frontend routes and backend API access rules.

## 👤 Author

**Himagiri Siddesh**

---

<div align="center">
Built with React, Node.js, and PostgreSQL
</div>
