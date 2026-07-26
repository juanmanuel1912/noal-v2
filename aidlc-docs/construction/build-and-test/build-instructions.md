# Build Instructions

## Prerequisites
- **Node.js**: v24.x (or any version supporting the installed dependency ranges)
- **Docker Desktop**: for local PostgreSQL (`docker compose`, v2 syntax)
- **Dependencies**: npm (used throughout — root, `backend/`, `admin/`, `shared/validation/`)
- **Environment Variables**:
  - `backend/.env`: `DATABASE_URL`, `JWT_SECRET`, `PORT` (see `backend/.env.example`)
- **System Requirements**: Windows (this project was built/tested on Windows 11); should also work on macOS/Linux with Docker

## Build Steps

### 1. Start PostgreSQL
```bash
docker compose up -d
```
Wait for `noal-postgres` to report healthy: `docker compose ps`

### 2. Install Dependencies (four packages, in this order)
```bash
cd shared/validation && npm install && npm run build && cd ../..
cd backend && npm install && cd ..
npm install   # root (Expo mobile app)
cd admin && npm install && cd ..
```

### 3. Apply Database Schema
```bash
cd backend
npx prisma migrate deploy   # applies all 3 migrations (init, add_gender_to_user, add_selected_request_to_invitation, add_suspended_to_user)
npm run db:seed             # seeds 8 Lima restaurants
cd ..
```

### 4. Build All Units
```bash
cd backend && npm run build && cd ..    # tsc -> dist/
cd admin && npm run build && cd ..      # next build
npx tsc --noEmit                        # root mobile app type-check (Expo has no separate "build" step for dev)
```

### 5. Verify Build Success
- **Expected Output**: all three build commands exit 0 with no errors
- **Build Artifacts**: `backend/dist/`, `admin/.next/` (mobile app has no build artifact in dev — Metro bundles on demand via `expo start`)
- **Common Warnings**: Prisma will print a "package.json#prisma config deprecated" notice (harmless, Prisma 7 migration not needed for this MVP) and an "update available 6.19.3 -> 7.8.0" notice (intentionally pinned to v6, see reverse-engineering notes)

## Troubleshooting

### Build Fails with Dependency Errors
- **Cause**: `shared/validation` not built/linked before `backend`/root `npm install`
- **Solution**: Always `npm run build` inside `shared/validation/` first; re-run `npm install` in `backend/` and root if the linked package seems stale

### Build Fails with Prisma Errors
- **Cause**: `noal-postgres` container not running, or `DATABASE_URL` mismatched
- **Solution**: `docker compose up -d`, confirm `backend/.env`'s `DATABASE_URL` matches `docker-compose.yml`'s credentials

### Backend Won't Start — Port 3000 In Use
- **Cause**: A previous dev server instance still running (common during iterative development)
- **Solution**: find and stop the existing `nodemon`/`ts-node` process before starting a new one
