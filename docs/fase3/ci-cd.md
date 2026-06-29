# CI/CD

## Que es

Pipelines de GitHub Actions para validar, construir, publicar imagenes y desplegar Quetxal TV.

## Como funciona en este proyecto

- `.github/workflows/ci.yml`: pruebas y checks por servicio.
- `.github/workflows/cd-develop.yml`: deploy develop a VM con Docker Compose.
- `.github/workflows/release.yml`: release versionado a GKE con OIDC, `kubectl set image`, rollout, smoke tests y rollback.
- `.github/workflows/backup.yml`: backups programados por SSH.

El workflow `cd-release-gke.yml` antiguo usa `GCP_SA_KEY`; debe tratarse como legacy hasta deshabilitarlo o migrarlo a OIDC.

## Archivos involucrados

- `.github/workflows/ci.yml`
- `.github/workflows/cd-develop.yml`
- `.github/workflows/release.yml`
- `.github/workflows/cd-release-gke.yml`
- `.github/workflows/backup.yml`
- `scripts/smoke-tests.sh`
- `scripts/smoke-tests.cmd`

## Comandos de validacion

```bash
npx --yes prettier@3.3.3 --check .github/workflows/release.yml
BASE_URL=http://localhost:5173 bash scripts/smoke-tests.sh
cmd /c scripts\smoke-tests.cmd http://localhost:5173
```

## Comandos que NO deben ejecutarse sin autorizacion

```bash
git tag v1.0.0
git push origin v1.0.0
docker push
kubectl apply -k k8s
```

Los comandos anteriores modifican repositorio, registry o cluster. Solo ejecutarlos con autorizacion explicita.

## Capturas pendientes

- CI exitoso.
- Release exitoso.
- Rollout exitoso.
- Smoke tests en Actions.
- Rollback simulado o documentado.

## Riesgos

- `cd-release-gke.yml` legacy usa `GCP_SA_KEY`, incompatible con la politica de no crear keys.
- `cd-develop.yml` usa SSH y `latest`; rollback es limitado.
- Smoke tests actuales cubren rutas criticas, no pruebas E2E completas.

## Preparacion pendiente para CI/CD GKE

Estado previo listo despues del fix funcional del 2026-06-28:

- Construir solo servicios con cambios detectados por paths: `auth-service`, `gateway`, `frontend`, `playback-service`, `notification-service` si cambia su carpeta.
- Generar tag fijo desde SHA corto y fecha, por ejemplo `fase3-<sha>-<yyyymmdd>`, sin usar `latest` como tag principal.
- Ejecutar migraciones idempotentes antes del rollout. Para playback existe `playback_notification_service/service_playback/backend/migrations/001_add_second_stopped_to_playback_history.sql`; debe aplicarse en PostgreSQL externo, no en DBs internas de Kubernetes.
- Orden sugerido: tests/build, docker build, docker push, migraciones DB, `kubectl set image`, `kubectl rollout status`, smoke basico, smoke funcional.
- Rollback: usar las imagenes actuales del deployment antes de `set image` y generar comandos equivalentes a `docs/fase3/evidencias/rollback-commands-before-functional-fix.txt`.
- Secrets necesarios: acceso a GHCR, credenciales/OIDC de GCP para GKE, acceso seguro a PostgreSQL externo para migraciones, namespace `quetxal-tv-prod`, cluster `quetxal-tv-release`, project `project-4b24b3bf-1e2c-41b8-b73`.
- Smoke post-deploy: `scripts/smoke-tests.cmd` y `scripts/smoke-functional-watch-party.cmd`; no guardar tokens generados por pruebas.

## Nota para gateway-watch-party

La rama `fix/desplieguek8s` separa `/watch-party` hacia `gateway-watch-party`, un deployment de gateway con 1 replica para conservar salas en memoria sin depender de Redis/pubsub. CI/CD debe considerar:

- Cambios en `gateway/**`: construir una sola imagen `gateway:<tag>` y usarla tanto en `deployment/gateway` como en `deployment/gateway-watch-party`.
- Cambios en `k8s/04-frontend-gateway.yaml` o `k8s/05-ingress.yaml`: ejecutar dry-run especifico antes de aplicar.
- Rollout requerido: `gateway`, `gateway-watch-party` y `frontend` si tambien cambia el frontend.
- Validacion obligatoria: smoke basico y `scripts\smoke-functional-watch-party.cmd`.
