# SA_PROYECTO_G2

Unified local Docker setup for the Quetxal TV project.

## Prerequisites

- Docker Desktop
- Git
- Available local ports:

| Port | Service |
| --- | --- |
| 3000 | API Gateway |
| 5173 | Frontend |
| 5432 | Shared PostgreSQL (`db_server`) |
| 5433 | Subscription PostgreSQL |
| 50051 | Auth service |
| 50052 | Catalog rating service |
| 50053 | Subscription/FX service |
| 50054 | Playback service |
| 50055 | Notification service |
| 6379 | Redis |

## Clean Startup

Run from the repository root.

For CMD:

```cmd
git pull
docker compose down -v
docker compose up -d --build
docker compose ps -a
```

`docker compose down -v` deletes local Docker volumes and resets local databases. This is useful for validating a clean setup. It does not delete source files.

## Local Database Setup

The local Compose stack includes a one-shot setup job named `shared_db_setup`.

It automatically:

- Applies `auth_service/migrations/*.sql` to `db_auth`.
- Applies `catalog_rating_service/db/catalog_rating_db_postgresql.sql` to `db_catalog`.
- Applies `catalog_rating_service/db/seed.sql` to `db_catalog`.

`shared_db_setup` is expected to show `Exited (0)` in `docker compose ps -a`. This is not an error. It means the setup job completed successfully, and then `auth_service` and `catalog_rating_service` can start with their required schemas loaded.

## Database Validation

For CMD or PowerShell:

```cmd
docker exec db_server psql -U postgres -d db_auth -c "SELECT to_regclass('public.accounts') AS accounts_table;"
docker exec db_server psql -U postgres -d db_catalog -c "SELECT count(*) AS published_content FROM vw_catalogo_publicado;"
```

Expected results:

- `accounts_table = accounts`
- `published_content = 5`

## Gateway Validation

For CMD:

```cmd
curl -i http://localhost:3000/docs
curl -i http://localhost:3000/catalog
```

For PowerShell:

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:3000/docs
Invoke-WebRequest -UseBasicParsing http://localhost:3000/catalog
```

Modern Windows includes `curl` for CMD. If `curl` is unavailable, use PowerShell with `Invoke-WebRequest`.

## Main URLs

- Frontend: http://localhost:5173
- Gateway docs: http://localhost:3000/docs
- Catalog endpoint: http://localhost:3000/catalog

## Known Local Warning

`notification_service` may log SMTP warnings like:

```text
connect ECONNREFUSED ...:1025
```

This is non-blocking unless email testing is required. It happens when no local SMTP server exists at `host.docker.internal:1025`. Start an SMTP catcher on port `1025` or adjust `SMTP_HOST`/`SMTP_PORT` if you need to test email delivery.

## Troubleshooting

Inspect logs:

```cmd
docker compose logs --tail=100 gateway
docker compose logs --tail=100 frontend
docker compose logs --tail=100 auth_service
docker compose logs --tail=100 catalog_rating_service
```

Restart one service:

```cmd
docker compose restart <service_name>
```

Reset everything:

```cmd
docker compose down -v
docker compose up -d --build
```
