# Meeting Room Booking System — Interview Snapshot (Not Finished)

> ⚠️ **Not integrated with the API — this is the state at the end of the interview session.**
> Backend and frontend each work on their own, but they are **not connected yet**:
> the frontend runs on **in-memory mock data** (`VITE_USE_MOCK=true`).

## Overview
Book a meeting room by time range, view bookings for a selected day, and cancel a booking with a one-time cancel code. Double booking of the same room is rejected (`409`).

**Stack:** React + Vite · NestJS + Prisma · PostgreSQL (Docker)

**Docs:** [Requirements](docs/Requirement.md) · [API spec](docs/api-spec.md) · [Data model](docs/data-model.md)

## Prerequisites
- Node.js 24+
- Docker

## Run the Backend
```bash
docker compose up -d            # PostgreSQL (dev + test DB)

cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run db:seed                 # seeds meeting rooms
npm run start:dev               # http://localhost:3000/api
```

## Run the Frontend (mock data)
```bash
cd frontend
cp .env.example .env            # VITE_USE_MOCK=true
npm install
npm run dev                     # http://localhost:5173
```

## Tests
```bash
# backend
cd backend
npm test                        # unit
cp .env.example .env.test       # then point DATABASE_URL to meeting_room_test
npm run test:e2e                # e2e (needs Docker DB)

# frontend
cd frontend
npm test
```
