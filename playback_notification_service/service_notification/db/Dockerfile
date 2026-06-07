# ============================================================
# Quetxal TV — Notification Service
# Dockerfile — Base de datos (PostgreSQL)
# Ubicación: service_notification/db/Dockerfile
# ============================================================

FROM postgres:16-alpine

# ── Variables de entorno por defecto (sobreescribibles por .env) ──
ENV POSTGRES_DB=notification_db
ENV POSTGRES_USER=notification_user
ENV POSTGRES_PASSWORD=notification_pass

# ── Copiar el script de inicialización ──
# PostgreSQL ejecuta automáticamente todo lo que esté en
# /docker-entrypoint-initdb.d/ al crear el contenedor por primera vez
COPY init.sql /docker-entrypoint-initdb.d/init.sql

# ── Puerto estándar de PostgreSQL ──
EXPOSE 5432
