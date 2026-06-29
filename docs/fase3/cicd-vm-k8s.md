# CI/CD VM APP + GKE

Fecha: 2026-06-29

## Flujos

### Pull Request

Workflow: `.github/workflows/ci.yml`

- Ejecuta tests/cobertura de servicios Node.
- Ejecuta build/vet para Go.
- Ejecuta sintaxis Python para catalog.
- No despliega.

### develop -> VM APP

Workflow: `.github/workflows/cd-develop.yml`

- Trigger: push a `develop`.
- Ejecuta CI reutilizable.
- Construye imagenes con tag `develop-<short_sha>`.
- Publica imagenes en GHCR.
- Ejecuta Ansible contra la VM APP.
- Renderiza `.env` en `/opt/quetxal-tv` desde GitHub Secrets.
- Ejecuta `docker compose pull` y `docker compose up -d`.
- Ejecuta smoke tests contra `APP_VM_PUBLIC_URL`.

### tag v* -> GKE

Workflow: `.github/workflows/release.yml`

- Trigger: push de tag `v*`, por ejemplo `v2.0.0`.
- Ejecuta CI reutilizable.
- Construye imagenes con tag de release.
- Crea/actualiza ConfigMap y Secret de DB externa desde GitHub Secrets.
- Aplica manifests Kubernetes.
- Pinnea deployments a imagenes de release.
- Valida rollouts y que no exista `:latest`.
- Ejecuta smoke tests contra `https://8.232.127.115.nip.io`.
- Genera reporte Locust HTML si existe `load-tests/locustfile.py`.

## Secrets requeridos

- `GHCR_TOKEN`
- `GHCR_USERNAME`
- `GCP_PROJECT_ID`
- `GCP_SA_KEY`
- `GKE_CLUSTER`
- `GKE_ZONE`
- `APP_VM_HOST`
- `APP_VM_USER`
- `APP_VM_SSH_KEY`
- `APP_VM_PUBLIC_URL`
- `DB_HOST`
- `DB_USER`
- `DB_PASSWORD`
- `DB_SUBSCRIPTION_PASSWORD`
- `DB_PLAYBACK_PASSWORD`
- `DB_NOTIFICATION_PASSWORD`
- `JWT_SECRET`
- `GCS_SERVICE_ACCOUNT_JSON` si se decide usar key file en vez de service account de VM.

No guardar secrets reales en Git.

## Rollback

- VM APP: volver a ejecutar el workflow con un commit estable o ejecutar Ansible con un `app_image_tag` anterior.
- GKE: `kubectl rollout undo deployment/<name> -n quetxal-tv-prod`.
- DB: no hay cambios destructivos ni migraciones automaticas en estos workflows.
