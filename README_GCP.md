# Quetxal TV GCP VM APP Setup

This repository now supports two production-style deployments:

- GKE deployment through Kubernetes Ingress.
- Compute Engine VM APP deployment through Docker Compose.

The VM APP must not run transactional databases. It connects to the external PostgreSQL VM at `10.128.0.3`.

## Public Ports

Only these ports should be open publicly on VM APP:

- `80`: HTTP reverse proxy.
- `443`: Reserved for HTTPS reverse proxy/TLS.

Do not expose PostgreSQL, Redis, or gRPC service ports publicly.

## Runtime Files

Copy the example and create the real file on the VM:

```sh
cp .env.cloud.example /opt/quetxal-tv/.env
```

Replace placeholders with values from your secret store or CI/CD secrets. Do not commit the real `.env`.

## Deploy On VM APP

```sh
cd /opt/quetxal-tv
docker compose --env-file .env -f docker-compose.cloud.yml pull
docker compose --env-file .env -f docker-compose.cloud.yml up -d --remove-orphans
docker compose --env-file .env -f docker-compose.cloud.yml ps
```

## Expected Services

- `frontend`
- `gateway`
- `gateway-watch-party`
- `auth-service`
- `catalog-rating-service`
- `subscription-service`
- `playback-service`
- `notification-service`
- `redis`
- `reverse-proxy`

No Postgres/MySQL/MongoDB service should appear in VM APP compose.

## Validation

```sh
curl -I http://APP_VM_EXTERNAL_IP/
curl -I http://APP_VM_EXTERNAL_IP/docs
curl -I "http://APP_VM_EXTERNAL_IP/api/catalog?page=1&pageSize=5"
```

For HTTPS with nip.io, configure certificates after the VM external IP exists:

```text
https://APP_VM_EXTERNAL_IP.nip.io
```
