#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
MIGRATIONS_DIR="${SERVICE_DIR}/migrations"

FILES=(
  "001_create_auth_tables.sql"
  "002_create_auth_functions.sql"
  "003_create_auth_triggers.sql"
  "004_create_account_profile_summary.sql"
)

if [[ "${1:-}" == "--dry-run" ]]; then
  printf 'SQL scripts to apply:\n'
  for file in "${FILES[@]}"; do
    printf '  - %s/%s\n' "${MIGRATIONS_DIR}" "${file}"
  done
  exit 0
fi

for file in "${FILES[@]}"; do
  path="${MIGRATIONS_DIR}/${file}"
  if [[ ! -f "${path}" ]]; then
    printf 'Missing SQL script: %s\n' "${path}" >&2
    exit 1
  fi
done

if [[ -n "${DATABASE_URL:-}" ]]; then
  if ! command -v psql >/dev/null 2>&1; then
    printf 'DATABASE_URL is set, but psql is not installed in this environment.\n' >&2
    exit 1
  fi

  for file in "${FILES[@]}"; do
    printf 'Applying %s with DATABASE_URL...\n' "${file}"
    psql "${DATABASE_URL}" -v ON_ERROR_STOP=1 -f "${MIGRATIONS_DIR}/${file}"
  done
else
  DB_CONTAINER="${DB_CONTAINER:-db_server}"
  DB_USER="${DB_USER:-postgres}"
  DB_NAME="${DB_NAME:-db_auth}"

  if ! docker inspect "${DB_CONTAINER}" >/dev/null 2>&1; then
    printf 'Docker container not found: %s\n' "${DB_CONTAINER}" >&2
    exit 1
  fi

  for file in "${FILES[@]}"; do
    printf 'Applying %s to %s/%s...\n' "${file}" "${DB_CONTAINER}" "${DB_NAME}"
    docker exec -i "${DB_CONTAINER}" psql -v ON_ERROR_STOP=1 -U "${DB_USER}" -d "${DB_NAME}" < "${MIGRATIONS_DIR}/${file}"
  done
fi

printf 'Auth database scripts applied successfully.\n'
