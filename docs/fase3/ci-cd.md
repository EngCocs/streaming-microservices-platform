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
- `scripts/smoke-tests.ps1`

## Comandos de validacion

```bash
npx --yes prettier@3.3.3 --check .github/workflows/release.yml
BASE_URL=http://localhost:5173 bash scripts/smoke-tests.sh
powershell -ExecutionPolicy Bypass -File scripts/smoke-tests.ps1 -BaseUrl "http://localhost:5173"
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
