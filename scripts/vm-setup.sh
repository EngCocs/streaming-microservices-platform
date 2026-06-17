#!/usr/bin/env bash
# vm-setup.sh — One-time setup script for the Quetzal TV GCE server.
# Run as a regular user (not root). The script will use sudo where needed.
# Usage: bash vm-setup.sh <PUBLIC_IP> <GHCR_PAT> <JWT_SECRET> [SMTP_USER] [SMTP_PASS]
set -euo pipefail

PUBLIC_IP="${1:?Usage: bash vm-setup.sh <PUBLIC_IP> <GHCR_PAT> <JWT_SECRET> [SMTP_USER] [SMTP_PASS]}"
GHCR_PAT="${2:?GHCR_PAT required}"
JWT_SECRET="${3:?JWT_SECRET required}"
SMTP_USER="${4:-}"
SMTP_PASS="${5:-}"

REPO_DIR="/home/pgschaart/SA_PROYECTO_G2"
REPO_URL="https://github.com/DANGAL159/SA_PROYECTO_G2.git"

echo "======================================================="
echo " Quetzal TV — VM setup"
echo " Public IP : ${PUBLIC_IP}"
echo " Repo dir  : ${REPO_DIR}"
echo "======================================================="

# ─── 1. Install Docker ────────────────────────────────────────────────────
if ! command -v docker &>/dev/null; then
  echo "[setup] Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  sudo usermod -aG docker "$USER"
  echo "[setup] Docker installed. You may need to log out and back in for group changes."
else
  echo "[setup] Docker already installed — skipping."
fi

# ─── 2. Install Git ───────────────────────────────────────────────────────
if ! command -v git &>/dev/null; then
  echo "[setup] Installing Git..."
  sudo apt-get update -qq && sudo apt-get install -y -qq git
else
  echo "[setup] Git already installed — skipping."
fi

# ─── 3. Create directories ────────────────────────────────────────────────
echo "[setup] Creating project and backup directories..."
mkdir -p "${REPO_DIR}" /backups/quetzal-tv
sudo chown -R "$USER":"$USER" /backups

# ─── 4. Clone or update repo ─────────────────────────────────────────────
if [ -d "${REPO_DIR}/.git" ]; then
  echo "[setup] Repo already cloned — pulling latest develop..."
  git -C "${REPO_DIR}" fetch origin
  git -C "${REPO_DIR}" checkout develop
  git -C "${REPO_DIR}" pull origin develop
else
  echo "[setup] Cloning repo..."
  git clone "${REPO_URL}" "${REPO_DIR}"
  git -C "${REPO_DIR}" checkout develop
fi

# ─── 5. Write .env files ──────────────────────────────────────────────────
echo "[setup] Writing .env files..."

# Root env (for docker compose variable interpolation)
cat > "${REPO_DIR}/.env.gcp" <<EOF
PUBLIC_IP=${PUBLIC_IP}
VITE_API_URL=http://${PUBLIC_IP}:3000
VITE_DEFAULT_CURRENCY=GTQ
CORS_ORIGIN=http://${PUBLIC_IP}:5173,http://${PUBLIC_IP}:3000
EOF

# auth_service
cat > "${REPO_DIR}/auth_service/.env" <<EOF
AUTH_SERVICE_PORT=50051
DATABASE_URL=postgresql://postgres:postgres@db_server:5432/db_auth
DB_SSL=false
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=
COOKIE_SECURE=false
NODE_ENV=production
EOF

# gateway
cat > "${REPO_DIR}/gateway/.env" <<EOF
PORT=3000
CORS_ORIGIN=http://${PUBLIC_IP}:5173,http://${PUBLIC_IP}:3000
AUTH_GRPC_URL=auth_service:50051
CATALOG_GRPC_URL=catalog_rating_service:50052
SUBSCRIPTION_GRPC_URL=subscription_service:50053
PLAYBACK_GRPC_URL=playback_service:50054
NOTIFICATION_GRPC_URL=notification_service:50055
COOKIE_NAME=refresh_token
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
EOF

# frontend
cat > "${REPO_DIR}/frontend/.env.local" <<EOF
VITE_API_URL=http://${PUBLIC_IP}:3000
VITE_GOOGLE_CLIENT_ID=
VITE_DEFAULT_CURRENCY=GTQ
EOF

# catalog_rating_service
cat > "${REPO_DIR}/catalog_rating_service/.env" <<EOF
GRPC_HOST=0.0.0.0
GRPC_PORT=50052
DB_HOST=db_server
DB_PORT=5432
DB_NAME=db_catalog
DB_USER=postgres
DB_PASSWORD=postgres
EOF

# subscription-fx-service
cat > "${REPO_DIR}/subscription-fx-service/.env" <<EOF
GRPC_PORT=50053
APP_ENV=production
DB_HOST=subscription_db
DB_PORT=5432
DB_NAME=subscription_fx_db
DB_USER=admin_sub
DB_PASSWORD=password_sub
DB_SSLMODE=disable
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
FX_CACHE_TTL_SECONDS=3600
FX_API_URL=https://api.exchangerate-api.com/v4/latest/USD
FX_API_KEY=
JWT_SECRET=${JWT_SECRET}
AUTH_SERVICE_ADDR=auth_service:50051
NOTIFICATION_SERVICE_ADDR=notification_service:50055
EOF

# playback_service
cat > "${REPO_DIR}/playback_notification_service/service_playback/backend/.env" <<EOF
GRPC_PORT=50054
DB_HOST=playback_db
DB_PORT=5432
DB_NAME=playback_db
DB_USER=playback_user
DB_PASSWORD=playback_pass
EOF

# notification_service
cat > "${REPO_DIR}/playback_notification_service/service_notification/backend/.env" <<EOF
GRPC_PORT=50055
DB_HOST=notification_db
DB_PORT=5432
DB_NAME=notification_db
DB_USER=notification_user
DB_PASSWORD=notification_pass
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=${SMTP_USER}
SMTP_PASS=${SMTP_PASS}
MAIL_FROM=noreply@quetxal.tv
POLL_INTERVAL_MS=5000
EOF

echo "[setup] All .env files written."

# ─── 6. Authenticate to GHCR ─────────────────────────────────────────────
echo "[setup] Logging in to GitHub Container Registry..."
echo "${GHCR_PAT}" | docker login ghcr.io -u dangal159 --password-stdin
echo "[setup] GHCR login successful."

# ─── 7. Pull images and start services ───────────────────────────────────
echo "[setup] Pulling Docker images from GHCR..."
docker compose -f "${REPO_DIR}/docker-compose.cloud.yml" --env-file "${REPO_DIR}/.env.gcp" pull

echo "[setup] Starting all services..."
docker compose -f "${REPO_DIR}/docker-compose.cloud.yml" --env-file "${REPO_DIR}/.env.gcp" up -d --remove-orphans

echo ""
echo "======================================================="
echo " Setup complete!"
echo " Gateway  : http://${PUBLIC_IP}:3000"
echo " Frontend : http://${PUBLIC_IP}:5173"
echo ""
echo " Check service status:"
echo "   docker compose -f ${REPO_DIR}/docker-compose.cloud.yml ps"
echo ""
echo " View logs:"
echo "   docker compose -f ${REPO_DIR}/docker-compose.cloud.yml logs -f gateway"
echo "======================================================="
