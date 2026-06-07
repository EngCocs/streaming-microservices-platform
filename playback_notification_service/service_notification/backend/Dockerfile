# ============================================================
# Quetxal TV - Notification Service
# Dockerfile - Backend gRPC (NestJS)
# Ubicacion: service_notification/backend/Dockerfile
# ============================================================

FROM node:22-alpine AS builder

WORKDIR /app

# Instalar dependencias primero para aprovechar el cache de Docker
COPY package*.json ./
RUN npm ci

# Copiar el codigo fuente y compilar NestJS
COPY . .
RUN npm run build

# ------------------------------------------------------------

FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV GRPC_PORT=50055

# Copiar solo lo necesario para ejecutar el servicio
COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/proto ./dist/proto

EXPOSE 50055

CMD ["node", "dist/main"]
