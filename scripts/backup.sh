#!/usr/bin/env bash
# Backup all PostgreSQL databases for Quetzal TV.
# Redis is excluded intentionally (ephemeral cache only).
# Run from the server where docker-compose.cloud.yml is active.
set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="${HOME:-/home/pgschaart}/backups/quetzal-tv/${TIMESTAMP}"
RETENTION_DAYS=7

mkdir -p "${BACKUP_DIR}"
echo "[backup] Starting — ${TIMESTAMP}"

# ─── Database targets ──────────────────────────────────────────────────────
# Format: "db_name|container_name|pg_user|pg_password"
TARGETS=(
  "db_auth|db_server|postgres|postgres"
  "db_catalog|db_server|postgres|postgres"
  "subscription_fx_db|subscription_db|admin_sub|password_sub"
  "playback_db|playback_db|playback_user|playback_pass"
  "notification_db|notification_db|notification_user|notification_pass"
)

for entry in "${TARGETS[@]}"; do
  IFS='|' read -r DB CONTAINER USER PASS <<< "${entry}"
  OUT="${BACKUP_DIR}/${DB}.sql.gz"

  echo "[backup] Dumping ${DB} from container ${CONTAINER}..."
  docker exec -e PGPASSWORD="${PASS}" "${CONTAINER}" \
    pg_dump -U "${USER}" "${DB}" | gzip > "${OUT}"

  echo "[backup] OK — ${OUT} ($(du -sh "${OUT}" | cut -f1))"
done

# ─── Remove old backups ────────────────────────────────────────────────────
echo "[backup] Removing backups older than ${RETENTION_DAYS} days..."
find "${HOME:-/home/pgschaart}/backups/quetzal-tv" -maxdepth 1 -type d -mtime "+${RETENTION_DAYS}" -exec rm -rf {} + 2>/dev/null || true

echo "[backup] Done — all files in ${BACKUP_DIR}"
