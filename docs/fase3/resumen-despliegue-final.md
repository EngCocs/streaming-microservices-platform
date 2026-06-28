# Resumen despliegue final Fase 3

Fecha de revision: 2026-06-28

## Arquitectura final

- Cliente/Navegador entra por `http://8.232.127.115`.
- Google Cloud Load Balancer / Ingress enruta hacia GKE.
- Cluster GKE: `quetxal-tv-release`.
- Namespace app: `quetxal-tv-prod`.
- Namespace monitoreo: `monitoring`.
- GKE ejecuta frontend, gateway, microservicios y Redis.
- PostgreSQL productivo reside fuera de Kubernetes en Compute Engine.
- VM PostgreSQL externa: `instance-20260609-081520`.
- IP privada PostgreSQL: `10.128.0.3`.
- PostgreSQL externo corre en Docker como `quetxal-postgres` en puerto `5432`.
- Cloud Storage se usa para media con bucket `quetxal-tv-media-project-4b24b3bf-1e2c-41b8-b73`.
- Prometheus/Grafana corren en namespace `monitoring`.
- Las DB internas en Kubernetes quedan como rollback temporal; no son la arquitectura objetivo.

## Componentes principales

- `frontend`
- `gateway`
- `auth-service`
- `catalog-rating-service`
- `subscription-service`
- `playback-service`
- `notification-service`
- `redis`

## PostgreSQL externo

Bases restauradas y validadas desde GKE:

- `db_auth`: contiene `accounts`, `audit_logs`, `credential_audit`, `profiles`, `sessions`.
- `db_catalog`: contiene tablas de catalogo, ratings y auditoria.
- `subscription_fx_db`: contiene planes, pagos, suscripciones, historial y fallback FX.
- `playback_db`: contiene `playback_history`.
- `notification_db`: contiene eventos y logs de notificaciones.

## Variables DB verificadas

- `auth-service`: `DATABASE_URL` apunta a `10.128.0.3:5432/db_auth`.
- `catalog-rating-service`: `DB_HOST=10.128.0.3`, `DB_NAME=db_catalog`.
- `subscription-service`: `DB_HOST=10.128.0.3`, `DB_NAME=subscription_fx_db`.
- `playback-service`: `DB_HOST=10.128.0.3`, `DB_NAME=playback_db`.
- `notification-service`: `DB_HOST=10.128.0.3`, `DB_NAME=notification_db`.
- `gateway`: `AUDIT_DB_BASE_URL` apunta a `10.128.0.3:5432` como base; `AuditService` agrega `/db_auth` y `/db_catalog` internamente.

No se deben documentar passwords reales en este repositorio.

## Kubernetes

Estado observado:

- Todos los deployments principales estaban `1/1 Running`.
- Ingress `quetxal-ingress` expone `8.232.127.115`.
- No hay CronJob activo en `quetxal-tv-prod` al momento de la revision.
- DBs internas quedaron escaladas a `0/0` como rollback temporal sin borrar PVCs ni Deployments.

## Cloud Storage

Variables observadas en `gateway`:

- `STORAGE_DRIVER=gcs`.
- `GCS_MEDIA_BUCKET=quetxal-tv-media-project-4b24b3bf-1e2c-41b8-b73`.
- `GOOGLE_APPLICATION_CREDENTIALS` no esta definido.
- `GCS_BACKUP_BUCKET` no esta definido en gateway.

Esto es consistente con Workload Identity / Service Account de GKE para media. Si se requiere backup desde aplicacion, definir `GCS_BACKUP_BUCKET` en el componente responsable, no en codigo.

## Observabilidad

Namespace `monitoring` activo con Helm release:

- `quetxal-monitoring`
- Chart: `kube-prometheus-stack`
- Grafana Running.
- Prometheus Running.
- Alertmanager Running.
- kube-state-metrics Running.
- node-exporter Running en nodos.

Comandos de port-forward:

```bash
kubectl port-forward -n monitoring svc/quetxal-monitoring-grafana 3001:80
kubectl port-forward -n monitoring svc/quetxal-monitoring-kube-pr-prometheus 9090:9090
```

Dashboards sugeridos para capturas:

- Kubernetes / Compute Resources / Cluster.
- Kubernetes / Compute Resources / Namespace (Pods).
- Kubernetes / Compute Resources / Pod.
- Node Exporter / Nodes.
- Prometheus Targets.

## Smoke tests

Evidencias:

- `docs/fase3/evidencias/smoke-cmd-last.txt`: ejecucion local con `curl.exe`; rutas solicitadas respondieron HTTP 200.
- `docs/fase3/evidencias/curl-from-cluster-last.txt`: ejecucion desde pod temporal dentro de GKE; rutas respondieron HTTP 200.

Rutas validadas desde GKE:

- `/`
- `/docs`
- `/api/catalog`
- `/api/plans?currency=GTQ`
- `/health`
- `/cities`
- `/billboard`
- `/seats?functionId=1`

Rutas validadas localmente con `scripts/smoke-tests.cmd`:

- `/`
- `/health`
- `/cities`
- `/billboard`
- `/seats?functionId=1`

## Imagenes Docker generadas y desplegadas

Tag planificado:

- `fase3-ba57ae4-20260628`

Docker Desktop fue habilitado y las imagenes nuevas fueron construidas, publicadas en GHCR y desplegadas en GKE con el tag fijo:

- `fase3-ba57ae4-20260628`

Evidencias:

- `docs/fase3/evidencias/images-before-deploy.txt`
- `docs/fase3/evidencias/images-before-new-tag-deploy.txt`
- `docs/fase3/evidencias/images-after-new-tag-deploy.txt`
- `docs/fase3/evidencias/docker-build-commands.txt`
- `docs/fase3/evidencias/docker-build-result.txt`
- `docs/fase3/evidencias/docker-push-result.txt`
- `docs/fase3/evidencias/kubectl-set-image-commands.txt`
- `docs/fase3/evidencias/rollback-commands-before-new-images.txt`
- `docs/fase3/evidencias/smoke-after-new-tag-deploy.txt`
- `docs/fase3/evidencias/smoke-after-internal-db-scale0.txt`

Tabla desplegada:

| Servicio | Imagen | Tag | Deployment | Estado |
| --- | --- | --- | --- | --- |
| frontend | `ghcr.io/dangal159/quetzal-tv/frontend` | `fase3-ba57ae4-20260628-fix1` | `frontend` | Rollout OK |
| gateway | `ghcr.io/dangal159/quetzal-tv/gateway` | `fase3-ba57ae4-20260628` | `gateway` | Rollout OK |
| auth-service | `ghcr.io/dangal159/quetzal-tv/auth-service` | `fase3-ba57ae4-20260628` | `auth-service` | Rollout OK |
| catalog-rating-service | `ghcr.io/dangal159/quetzal-tv/catalog-rating-service` | `fase3-ba57ae4-20260628` | `catalog-rating-service` | Rollout OK |
| subscription-service | `ghcr.io/dangal159/quetzal-tv/subscription-service` | `fase3-ba57ae4-20260628` | `subscription-service` | Rollout OK |
| playback-service | `ghcr.io/dangal159/quetzal-tv/playback-service` | `fase3-ba57ae4-20260628` | `playback-service` | Rollout OK |
| notification-service | `ghcr.io/dangal159/quetzal-tv/notification-service` | `fase3-ba57ae4-20260628` | `notification-service` | Rollout OK |

Durante la validacion se detecto que la DB externa no tenia la migracion `006_add_parental_control_to_profiles.sql`; se aplico de forma idempotente contra `db_auth`. Tambien se corrigio en runtime `AUDIT_DB_BASE_URL`, que no debe incluir `/db_auth`.

## Locust

Archivo base:

- `load-tests/locustfile.py`

Comando sugerido cuando se autorice carga ligera:

```bash
python -m locust -f load-tests\locustfile.py --headless -u 20 -r 2 -t 1m --host=http://8.232.127.115 --html load-tests\results\reporte-fase3.html
```

Resultado ejecutado:

- `python -m locust -f load-tests\locustfile.py --headless -u 20 -r 2 -t 1m --host=http://8.232.127.115 --html load-tests\results\reporte-fase3.html`
- Resultado: 621 requests, 0 fallos, HTML generado en `load-tests/results/reporte-fase3.html`.
- Evidencia: `docs/fase3/evidencias/locust-result.txt`.

Para rutas protegidas se uso `LOCUST_AUTH_TOKEN` temporal obtenido por login; no se guardo el token en archivos.

## ELK

ELK minimo fue instalado en namespace `logging`:

- `observability/elk/`
- `docs/fase3/elk.md`

Componentes:

- `elasticsearch` single-node con `emptyDir`.
- `logstash` con pipeline Beats -> Elasticsearch.
- `filebeat` DaemonSet recolectando logs de contenedores.
- `kibana` ClusterIP, sin exposicion publica.

Evidencias:

- `docs/fase3/evidencias/elk-pods.txt`
- `docs/fase3/evidencias/elk-services.txt`
- `docs/fase3/evidencias/elk-health.txt`
- `docs/fase3/evidencias/elk-indices.txt`

El cluster Elasticsearch esta `yellow`, esperado en single-node/demo por replicas no asignadas.

## Diagrama textual

```text
Cliente/Navegador
  -> Google Cloud Load Balancer / Ingress 8.232.127.115
    -> GKE quetxal-tv-release
      -> namespace quetxal-tv-prod
        -> frontend
        -> gateway
        -> auth-service
        -> catalog-rating-service
        -> subscription-service
        -> playback-service
        -> notification-service
        -> redis
      -> namespace monitoring
        -> Prometheus
        -> Grafana
        -> Alertmanager
        -> node-exporter
    -> Compute Engine VM PostgreSQL 10.128.0.3
      -> db_auth
      -> db_catalog
      -> subscription_fx_db
      -> playback_db
      -> notification_db
    -> Cloud Storage
      -> media bucket
      -> backups bucket cuando se active
```

## Estado de DBs internas

Las DBs internas fueron escaladas a 0 despues de validar que los servicios usan PostgreSQL externo y que los smoke tests pasan:

```bash
kubectl scale deployment db-server -n quetxal-tv-prod --replicas=0
kubectl scale deployment subscription-db -n quetxal-tv-prod --replicas=0
kubectl scale deployment playback-db -n quetxal-tv-prod --replicas=0
kubectl scale deployment notification-db -n quetxal-tv-prod --replicas=0
```

Esto no borra PVCs ni Deployments.

## Comandos para apagar DBs internas despues de aprobacion

Estos comandos no borran PVCs ni deployments; solo bajan replicas a 0:

```bash
kubectl scale deployment db-server -n quetxal-tv-prod --replicas=0
kubectl scale deployment subscription-db -n quetxal-tv-prod --replicas=0
kubectl scale deployment playback-db -n quetxal-tv-prod --replicas=0
kubectl scale deployment notification-db -n quetxal-tv-prod --replicas=0
```

Ya fueron ejecutados durante la validacion final. Mantenerlos documentados como referencia de arquitectura productiva.

## Rollback a DB interna

Si se requiere rollback:

```bash
kubectl scale deployment db-server -n quetxal-tv-prod --replicas=1
kubectl scale deployment subscription-db -n quetxal-tv-prod --replicas=1
kubectl scale deployment playback-db -n quetxal-tv-prod --replicas=1
kubectl scale deployment notification-db -n quetxal-tv-prod --replicas=1
```

Luego restaurar variables internas:

```bash
kubectl set env deployment/auth-service -n quetxal-tv-prod DATABASE_URL=postgresql://USER:REPLACE_WITH_PASSWORD@db-server:5432/db_auth
kubectl set env deployment/catalog-rating-service -n quetxal-tv-prod DB_HOST=db-server DB_NAME=db_catalog DB_USER=USER DB_PASSWORD=REPLACE_WITH_PASSWORD DB_PORT=5432
kubectl set env deployment/subscription-service -n quetxal-tv-prod DB_HOST=subscription-db DB_NAME=subscription_fx_db DB_USER=USER DB_PASSWORD=REPLACE_WITH_PASSWORD DB_PORT=5432
kubectl set env deployment/playback-service -n quetxal-tv-prod DB_HOST=playback-db DB_NAME=playback_db DB_USER=USER DB_PASSWORD=REPLACE_WITH_PASSWORD DB_PORT=5432
kubectl set env deployment/notification-service -n quetxal-tv-prod DB_HOST=notification-db DB_NAME=notification_db DB_USER=USER DB_PASSWORD=REPLACE_WITH_PASSWORD DB_PORT=5432
kubectl set env deployment/gateway -n quetxal-tv-prod AUDIT_DB_BASE_URL=postgresql://USER:REPLACE_WITH_PASSWORD@db-server:5432
```

Sustituir placeholders desde Secrets o valores operativos aprobados. No guardar passwords reales en Git.

## Costo controlado

No ejecutar antes de la calificacion si el ambiente debe estar disponible:

```bash
kubectl scale deployment db-server -n quetxal-tv-prod --replicas=0
kubectl scale deployment subscription-db -n quetxal-tv-prod --replicas=0
kubectl scale deployment playback-db -n quetxal-tv-prod --replicas=0
kubectl scale deployment notification-db -n quetxal-tv-prod --replicas=0
```

Para reducir costo despues de calificacion, coordinar tambien node pool, VM y workloads de monitoreo.

## Comandos para apagar ELK despues de calificacion

ELK consume recursos. Si despues de la calificacion se necesita liberar capacidad:

```bash
kubectl scale deployment elasticsearch -n logging --replicas=0
kubectl scale deployment logstash -n logging --replicas=0
kubectl scale deployment kibana -n logging --replicas=0
```

`filebeat` es DaemonSet y no usa replicas. Para apagarlo o eliminar ELK demo completamente, usar solo con autorizacion:

```bash
kubectl delete -k observability/elk
```

## Pendientes reales

- Tomar capturas finales de Grafana/Prometheus/GKE/GitHub Actions.
- Versionar o ignorar `.terraform.lock.hcl` segun politica del equipo; buena practica usual: versionarlo.
- Revisar configuracion de API externa FX; actualmente usa fallback DB cuando `FX_API_BASE_URL` no esta definido.

## Fix post-despliegue: Playback, Watch Party y GCS CORS

Fecha: 2026-06-28.

### GCS CORS

El bucket `quetxal-tv-media-project-4b24b3bf-1e2c-41b8-b73` fue verificado y actualizado con politica CORS versionada en:

- `infra/gcp/gcs-cors.json`

Politica aplicada:

- Origins: `http://8.232.127.115`, `http://localhost:5173`, `http://localhost:3000`.
- Methods: `GET`, `HEAD`.
- Headers expuestos: `Content-Type`, `Content-Length`, `Content-Range`, `Accept-Ranges`, `ETag`, `Range`.

Evidencias:

- `docs/fase3/evidencias/gcs-cors-after-fix.txt`
- `docs/fase3/evidencias/gcs-video-cors-headers-fix1.txt`

Resultado: el video de GCS responde `Access-Control-Allow-Origin: http://8.232.127.115` y soporta `Range` con HTTP `206 Partial Content`.

### Playback resume 401

La ruta `/api/playback/resume/:contentId` esta protegida por `JwtAuthGuard` en gateway. El frontend usa `apiRequest`, que envia `Authorization: Bearer <token>` y `X-Profile-Id` cuando existe sesion/perfil activo.

Diagnostico:

- Sin token o con token expirado, el resultado esperado es `401 Missing bearer token`.
- Con token temporal valido y `X-Profile-Id: 1`, `/api/playback/resume/9da453c6-81f4-421b-aa75-39fe90b14457` respondio HTTP `200`.
- `plan=NONE` no bloquea `resume`; las restricciones de plan aplican a otros flujos como descarga/reproduccion autorizada o Watch Party Premium.

Evidencia:

- `docs/fase3/evidencias/playback-resume-authenticated-fix1.txt`
- `docs/fase3/evidencias/jwt-env-vars-masked.txt`

### Watch Party WebSocket

Causa raiz: `gateway` monta WebSocket en `/watch-party`, pero el Ingress solo enrutaba `/api` al frontend, `/docs` al gateway y `/` al frontend. Por eso `ws://8.232.127.115/watch-party` caia en el frontend/Nginx SPA.

Correcciones:

- `k8s/05-ingress.yaml`: se agrego path `/watch-party` hacia service `gateway:3000`.
- `frontend/nginx.conf`: se agrego proxy WebSocket `/watch-party` hacia `gateway:3000` con headers `Upgrade` y `Connection`.
- Se construyo y desplego solo frontend con tag `fase3-ba57ae4-20260628-fix1`.
- `k8s/04-frontend-gateway.yaml` quedo pinneado a ese tag.

Evidencias:

- `docs/fase3/evidencias/frontend-fix1-build.txt`
- `docs/fase3/evidencias/frontend-fix1-push.txt`
- `docs/fase3/evidencias/frontend-fix1-deploy.txt`
- `docs/fase3/evidencias/watch-party-handshake-fix1.txt`

Resultado: el handshake externo a `/watch-party` llega al gateway y devuelve `101 Switching Protocols`; con token falso el cierre controlado es `Invalid token`, que confirma que el problema de ruta/proxy quedo resuelto.

### Smoke posterior

Evidencia:

- `docs/fase3/evidencias/smoke-after-playback-watch-fix1.txt`
- `docs/fase3/evidencias/gateway-logs-after-playback-watch-fix1.txt`
- `docs/fase3/evidencias/playback-logs-after-playback-watch-fix1.txt`
