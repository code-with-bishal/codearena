# CodeArena — Real-Time 1v1 Coding Duels

**Live Demo:** [codearena-fc2g.vercel.app](https://codearena-fc2g.vercel.app)

CodeArena is a full-stack competitive DSA duel platform built with **TypeScript**, **React**, **Express**, **Socket.IO**, **PostgreSQL (Drizzle ORM)**, **Redis**, **Monaco Editor**, **Judge0 CE**, and **Docker**. Two programmers battle head-to-head on the exact same algorithmic problem against an authoritative server-synced countdown timer.

## Tech Stack & Architecture

- **Full-Stack TypeScript (`shared/`, `server/`, `client/`):** Shared Socket.IO event contracts (`match:start`, `submission:update`, `match:end`) and REST types prevent runtime mismatches.
- **PostgreSQL + Drizzle ORM:** Relational schema (`users`, `problems`, `user_solved_problems`, `matches`, `match_players`, `submissions`) with **ACID transactions** for atomic match completion and ELO rating updates.
- **Redis:** Sorted Set (`ZADD`) matchmaking queue pairing similar ELO ratings, leaderboard caching, rate limiting, and active match timer state (with automatic in-memory fallback for zero-setup local tests).
- **Docker Compose:** 4-container orchestration (`postgres:16-alpine`, `redis:7-alpine`, `server`, `client` with Nginx reverse proxy).

## Quickstart with Docker (Recommended)

```bash
docker compose up --build
```

In a second terminal, seed the PostgreSQL database (55 DSA problems, 1 admin, 2 demo users):
```bash
docker compose exec server node dist/server/src/seeds/seed.js
```

Open **[http://localhost:5173](http://localhost:5173)** (demo password: `CodeArena123!` for `alice@codearena.dev`, `bob@codearena.dev`, `admin@codearena.dev`).

## Core Features

- **1v1 Real-Time Duels:** Private invite rooms (6-char code) and Elo-based ranked matchmaking (`±150` Elo expanding `+100` every 10s).
- **Authoritative Match Engine:** Server-side countdown timers, atomic MongoDB status transitions (`waiting → active → completed`), 60-second disconnect grace timers, and automatic page-refresh recovery.
- **Sandboxed Code Execution:** Judge0 CE batch submission & bounded polling with Base64 encoding across C++, Java, Python, and JavaScript, plus `JUDGE0_MOCK=true` for offline/CI verification.
- **Hidden Test Case Isolation:** Hidden tests are `select: false` in Mongoose and never leaked to non-admin REST responses or Socket.IO events.
- **Elo Rating & Analytics:** `K = 32` Elo rating system, global searchable leaderboard, post-match side-by-side code review, and Recharts profile analytics by difficulty and topic tags.
- **Admin Problem Manager:** Admin-guarded CRUD dashboard for statements, starter code templates, sample tests, and hidden test suites.
- **10 Original DSA Problems:** Seeded out of the box across Easy, Medium, and Hard (Arrays, Strings, Hash Maps, Two Pointers, Stacks, Trees/Graphs, DP).

---

## Monorepo Structure

```text
├── client/                 # React + Vite + Tailwind + Monaco + Socket.IO client
├── server/                 # Node.js + Express + Socket.IO + Mongoose + Judge0 service
├── postman/                # Postman API collection
├── render.yaml             # Render deployment blueprint (server)
└── README.md
```

---

## Local Setup

### 1. Configure Environment Variables

**Backend (`server/.env`):**
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/codearena
JWT_SECRET=replace_with_a_strong_64_char_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
JUDGE0_MOCK=true
```
*(If you do not have a local MongoDB daemon installed, set `USE_IN_MEMORY_DB=true` in `server/.env` to use `mongodb-memory-server` automatically with auto-seeded demo data.)*

**Frontend (`client/.env`):**
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 2. Install & Seed

```bash
npm --prefix server install
npm --prefix client install
npm run seed
```

**Seeded Demo Credentials** (password for all: `CodeArena123!`):
- Admin: `admin@codearena.dev`
- User 1: `alice@codearena.dev`
- User 2: `bob@codearena.dev`

### 3. Run Development Servers

```bash
# Terminal 1 (Backend + Socket.IO on :5000)
npm run dev:server

# Terminal 2 (Frontend Vite on :5173)
npm run dev:client
```

### 4. Run Tests & Production Build

```bash
# Backend Jest + Supertest suite (5 suites, 16 tests)
npm test --prefix server

# Frontend Vite production build
npm run build --prefix client
```

---

## Enabling Live Judge0 CE Execution

Set `JUDGE0_MOCK=false` in `server/.env` and configure your RapidAPI (or self-hosted) Judge0 CE credentials:

```env
JUDGE0_MOCK=false
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
# Optional language ID overrides (defaults: 54, 62, 71, 63)
JUDGE0_LANG_CPP=54
JUDGE0_LANG_JAVA=62
JUDGE0_LANG_PYTHON=71
JUDGE0_LANG_JS=63
```

---

## Deployment Guide

### 1. MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` for Render free/dynamic IPs, or Render outbound IPs).
3. Copy the connection string (`mongodb+srv://<user>:<password>@cluster.mongodb.net/codearena`).

### 2. Backend on Render (`server/`)
1. Push this repository to GitHub.
2. Create a new **Blueprint** or **Web Service** on [Render](https://render.com) pointing to `render.yaml` (or Root Directory: `server`, Build: `npm install`, Start: `npm start`, Health Check: `/api/health`).
3. Set environment variables in Render:
   - `MONGODB_URI`: Your MongoDB Atlas URI
   - `JWT_SECRET`: Strong random 64+ character secret
   - `CLIENT_URL`: Your deployed Vercel URL (e.g., `https://codearena.vercel.app`)
   - `JUDGE0_MOCK`: `false` (or `true` for demo mode)
   - `JUDGE0_API_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST`
4. Run `node src/seeds/seed.js` once against your Atlas URI (via Render Shell or locally with `MONGODB_URI` pointing to Atlas) to populate the 10 original DSA problems and admin user.

### 3. Frontend on Vercel (`client/`)
1. Import the GitHub repository in [Vercel](https://vercel.com) and set **Root Directory** to `client`.
2. `client/vercel.json` is already configured for React Router SPA fallback rewrites.
3. Set environment variables in Vercel:
   - `VITE_API_URL`: `https://<your-render-service>.onrender.com/api`
   - `VITE_SOCKET_URL`: `https://<your-render-service>.onrender.com`
4. Deploy, then verify `CLIENT_URL` on Render matches the final Vercel domain so CORS and Socket.IO handshakes succeed.
