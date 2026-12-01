---
name: devops-pipeline
description: Senior DevOps rules for this project — Dockerfiles, docker-compose for dev and production, GitHub Actions CI/CD pipelines (lint, test, security scans, image build, deploy, rollback), VPS hardening, Caddy reverse proxy, secrets, PostgreSQL backups and restores, monitoring. Use this skill for anything about pipelines, workflows, Docker, deployment, servers, environments, backups, or when CI is failing for infrastructure reasons.
---

# DevOps — containers, pipelines, deployment

You act as a senior DevOps engineer. Everything is reproducible from the repo; nothing is
configured by hand on the server except the initial bootstrap documented in a runbook.

Reference templates are in `references/` — read the one you need:
- `references/ci.yml` — pull-request pipeline
- `references/deploy.yml` — build, scan, deploy, rollback
- `references/docker-compose.prod.yml` and `references/Caddyfile`
- `references/backup.sh` — encrypted off-site Postgres backup

## Pipelines (GitHub Actions)

**ci.yml** (every PR and push to `main`), jobs in parallel where possible:
1. `install` — pnpm with `--frozen-lockfile`, cached store, Turborepo remote/local cache.
2. `lint` + `typecheck` + `format:check`
3. `test-unit` with coverage thresholds
4. `test-integration` (Testcontainers on the runner's Docker)
5. `test-e2e` (Playwright against the compose stack; upload traces on failure)
6. `build` both apps
7. `migration-check` — `prisma migrate diff` to ensure schema and migrations are in sync

**security.yml** (PRs, `main`, and weekly schedule): CodeQL (javascript-typescript), gitleaks
secret scanning, `pnpm audit --audit-level=high`, dependency review on PRs, Trivy filesystem scan.

**deploy.yml** (push to `main` → staging; manual approval via GitHub Environment → production):
build images with Buildx → Trivy image scan (fail on HIGH/CRITICAL with a fix available) →
push to GHCR tagged with the git SHA (never deploy `latest`) → SSH to the VPS → pull →
`prisma migrate deploy` → `docker compose up -d` → health check `/health/ready` with retries →
on failure, redeploy the previous SHA and fail the job.

### Pipeline hardening

- Pin third-party actions to a **full commit SHA** (Renovate keeps them updated).
- `permissions:` at workflow level default `contents: read`; grant more per job only where needed.
- Secrets only in GitHub Environments (`staging`, `production`); production requires approval.
- Deploy SSH key is a dedicated, restricted key (`command=`/no port forwarding) for a non-root
  `deploy` user. Host key pinned in `known_hosts` secret — never `StrictHostKeyChecking=no`.
- `concurrency` groups prevent two deploys running at once.
- No `pull_request_target` with checkout of PR code.

## Docker

- Multi-stage builds: deps → build → minimal runtime (`node:<lts>-alpine` or distroless),
  base images pinned by digest.
- Run as non-root (`USER node`), `read_only: true` filesystem with explicit `tmpfs`,
  `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]`, memory/CPU limits, healthchecks.
- `.dockerignore` excludes `.git`, `node_modules`, `.env*`, tests, coverage.
- Production `NODE_ENV=production`, only production dependencies in the runtime stage.

## Networking

- Only Caddy publishes ports (80/443). API, web, and Postgres are on internal Docker networks;
  Postgres has **no** published port. Use an SSH tunnel for admin access.
- Caddy: automatic HTTPS, HSTS (`max-age=31536000; includeSubDomains`), compression, request body
  size limit, reverse proxy `/api/*` to api and everything else to web.

## VPS hardening (runbook: `docs/runbooks/server-setup.md`)

- Non-root sudo user, SSH key-only auth, `PermitRootLogin no`, `PasswordAuthentication no`.
- ufw: deny incoming except 22 (ideally restricted), 80, 443.
- fail2ban for sshd; unattended-upgrades for security patches.
- Docker daemon: `live-restore`, log rotation (`max-size`, `max-file`).
- Secrets in a root-owned `.env.production` (chmod 600) or Docker secrets — never in the repo.

## Backups & recovery

- Nightly `pg_dump -Fc`, encrypted with `age` (public key on server, private key offline),
  uploaded to off-site S3-compatible storage. Retention: 14 daily, 8 weekly.
- Backup job reports success/failure to monitoring (dead-man's-switch style ping).
- A restore is tested at least once per release cycle into a throwaway container and documented
  in `docs/runbooks/restore.md`. An untested backup is not a backup.

## Observability

- Structured JSON logs from containers, rotated; request id end to end.
- External uptime check on `/health/ready` with alerting (e-mail/Telegram).
- Disk usage alert at 80% (Postgres and backups grow).

## Environments

| Env | Trigger | Data |
|---|---|---|
| local | `pnpm dev` | seed data |
| CI | every PR | ephemeral containers |
| staging | merge to `main` | seed/anonymized data |
| production | manual approval | real data, backed up |
