#!/usr/bin/env bash
# Template for infra/scripts/backup.sh — run nightly via systemd timer or cron as the deploy user.
set -euo pipefail

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

: "${AGE_RECIPIENT:?public age key required}"
: "${S3_BUCKET:?}"
: "${HEALTHCHECK_URL:?dead-man switch URL}"

# single quotes: variables are resolved inside the db container from its own env
docker compose -f /opt/gym-tracker/docker-compose.prod.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$WORKDIR/db.dump"

age -r "$AGE_RECIPIENT" -o "$WORKDIR/db-$STAMP.dump.age" "$WORKDIR/db.dump"

# rclone / aws-cli / restic — any S3-compatible target outside the VPS provider
rclone copy "$WORKDIR/db-$STAMP.dump.age" "remote:$S3_BUCKET/daily/"

# retention handled by bucket lifecycle rules (14 daily, 8 weekly)
curl -fsS -m 10 --retry 3 "$HEALTHCHECK_URL" > /dev/null
