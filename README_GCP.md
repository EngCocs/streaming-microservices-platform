# Quetxal TV GCP Compute Engine Setup

This is a simple Docker Compose setup for running the unified Quetxal TV project on a GCP Compute Engine VM.

Use `docker-compose.cloud.yml` for the VM. It keeps the same internal Docker network and reproducible database setup as local development, but only exposes the frontend and gateway publicly.

## Public Ports

Only these ports should be open publicly:

- `3000`: Gateway
- `5173`: Frontend

Do not expose PostgreSQL, Redis, or gRPC service ports publicly. They are internal Docker services only.

## GCP Firewall Rules

Allow only:

- TCP `22` for SSH
- TCP `3000` for the gateway
- TCP `5173` for the frontend

Do not open:

- PostgreSQL: `5432`, `5433`
- Redis: `6379`
- gRPC services: `50051`, `50052`, `50053`, `50054`, `50055`

## Environment File

Create a VM-specific environment file:

```sh
cp .env.gcp.example .env.gcp
```

Edit `.env.gcp` and replace `YOUR_GCP_VM_EXTERNAL_IP` with the external IP of the VM:

```env
PUBLIC_IP=YOUR_GCP_VM_EXTERNAL_IP
VITE_API_URL=http://YOUR_GCP_VM_EXTERNAL_IP:3000
VITE_DEFAULT_CURRENCY=GTQ
CORS_ORIGIN=http://YOUR_GCP_VM_EXTERNAL_IP:5173,http://YOUR_GCP_VM_EXTERNAL_IP:3000
```

Do not commit the real `.env.gcp` file if it contains secrets or VM-specific values.

## Start From Clean Volumes

Warning: `down -v` deletes local Docker volumes and resets local databases.

```sh
docker compose --env-file .env.gcp -f docker-compose.cloud.yml down -v
docker compose --env-file .env.gcp -f docker-compose.cloud.yml up -d --build
docker compose --env-file .env.gcp -f docker-compose.cloud.yml ps -a
```

## Database Validation

```sh
docker exec db_server psql -U postgres -d db_auth -c "SELECT to_regclass('public.accounts') AS accounts_table;"
docker exec db_server psql -U postgres -d db_catalog -c "SELECT count(*) AS published_content FROM vw_catalogo_publicado;"
```

Expected results:

- `accounts_table` = `accounts`
- `published_content` = `5`

## Gateway Validation

From the VM:

```sh
curl -i http://localhost:3000/docs
curl -i http://localhost:3000/catalog
```

Public URLs:

- `http://PUBLIC_IP:5173`
- `http://PUBLIC_IP:3000/docs`
- `http://PUBLIC_IP:3000/catalog`

Replace `PUBLIC_IP` with the VM external IP.

## shared_db_setup

`shared_db_setup` is a one-shot setup job. It waits for `db_server` to be healthy, applies auth migrations to `db_auth`, and applies catalog SQL plus seed data to `db_catalog`.

It is expected to show `Exited (0)` after startup. `Exited (0)` is not an error.

## Troubleshooting

Inspect service logs:

```sh
docker compose --env-file .env.gcp -f docker-compose.cloud.yml logs --tail=100 gateway
docker compose --env-file .env.gcp -f docker-compose.cloud.yml logs --tail=100 frontend
docker compose --env-file .env.gcp -f docker-compose.cloud.yml logs --tail=100 auth_service
docker compose --env-file .env.gcp -f docker-compose.cloud.yml logs --tail=100 catalog_rating_service
```

Restart one service:

```sh
docker compose --env-file .env.gcp -f docker-compose.cloud.yml restart gateway
```

Reset everything:

```sh
docker compose --env-file .env.gcp -f docker-compose.cloud.yml down -v
docker compose --env-file .env.gcp -f docker-compose.cloud.yml up -d --build
```
