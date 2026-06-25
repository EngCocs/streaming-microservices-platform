# Capturas pendientes

## Terraform

- `terraform plan` mostrando recursos a crear.
- Modulos detectados: network, gke, compute-db, storage y service-accounts.
- Variables cargadas desde `terraform.tfvars` local no versionado, sin mostrar secretos.

## Ansible

- Syntax-check exitoso.
- Playbook de DB ejecutado contra VM autorizada.
- PostgreSQL escuchando solo en red privada.
- node-exporter activo en VM externa.

## GKE

- Cluster `quetxal-tv-release`.
- Node pool activo.
- Namespace `quetxal-tv-prod`.
- Pods Running.

## Workloads

- Deployments de frontend, gateway y microservicios.
- ReplicaSets con imagen versionada.
- Rollout history.
- Readiness/liveness probes activas.

## Ingress

- Ingress publico.
- Rutas `/`, `/api/*` y `/docs`.
- Evidencia de que DBs, Redis y gRPC no estan expuestos publicamente.

## GitHub Actions

- Release iniciado por tag.
- Build y push de imagenes.
- `kubectl set image` con version exacta.
- Rollout status.
- Smoke tests.
- Rollback si se prueba manualmente.

## Prometheus

- Targets activos.
- Prometheus scraping de Kubernetes.
- Target de node-exporter de VM externa.

## Grafana

- Dashboard de cluster.
- Dashboard de pods/workloads.
- Dashboard de gateway.
- CPU, memoria y red.

## Kibana

- Discover con logs de `quetxal-tv-prod`.
- Filtro por gateway.
- Filtro por errores 4xx/5xx.
- Logs de auditoria o accion administrativa.

## Locust

- Locust UI.
- Prueba headless finalizada.
- Reporte HTML.
- RPS, fallos y percentiles.

## Smoke tests

- Ejecucion exitosa de `scripts/smoke-tests.sh`.
- Ejecucion exitosa de `scripts/smoke-tests.ps1`.
- Evidencia de `/`, `/docs`, `/api/catalog`, detalle con ID real y `/api/plans?currency=GTQ`.

No incluir capturas con tokens, secrets, passwords, cookies o datos sensibles.
