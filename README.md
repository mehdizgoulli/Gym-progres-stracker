# Gym Tracker

Private, invite-only web app for a small group of friends to track strength training, body
metrics and nutrition. See `CLAUDE.md` for the product, architecture and rules, and
`docs/SPRINTS.md` for the delivery plan.

## Prerequisites

- Node.js 24 (`.nvmrc`), pnpm via Corepack (`corepack enable`)
- Docker (dev database, integration tests, containerized stack)

## Getting started

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm dev
```

- Web: http://localhost:3000 (proxies `/api/*` to the API)
- API: http://localhost:3001/api/v1/health/ready, Swagger UI at `/api/v1/docs` (non-production only)
- Postgres: `localhost:5433` (user/password/db `gym`)

Registration needs an invite code. Create one (printed once, single use):

```bash
pnpm --filter api invite:create
```

After pulling changes, compare your `.env` files with the `.env.example` files: the API refuses to
start and names the variable if one is missing.

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test   # static checks + unit tests with coverage
pnpm test:int                              # API integration tests (Testcontainers, needs Docker)
pnpm test:e2e                              # Playwright; expects the app on E2E_BASE_URL (default :3000)
```

Containerized, production-like stack behind Caddy on http://localhost:8080:

```bash
docker compose -f infra/docker/docker-compose.yml --profile full up -d --build --wait
E2E_STACK=docker E2E_BASE_URL=http://localhost:8080 pnpm test:e2e
```
