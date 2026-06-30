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

## Fix funcional final 2026-06-28

Objetivo: integrar los cambios ya presentes en `develop` y dejar GKE funcional antes de CI/CD.

### Causa raiz

- Playback/resume: Kubernetes seguia ejecutando `playback-service:fase3-ba57ae4-20260628` y `playback_db.public.playback_history` no tenia la columna `second_stopped`. El servicio nuevo tambien intentaba ejecutar DDL con `playback_user`, que no es owner de la tabla; se corrigio para validar esquema existente y solo migrar si tiene permisos.
- Perfil infantil: `db_auth.public.profiles` ya tenia las columnas `is_child`, `parental_control_enabled`, `parental_pin_hash` y `max_allowed_rating`, pero Kubernetes seguia con `auth-service:fase3-ba57ae4-20260628`, sin el fix de limites de perfiles regulares + 1 perfil infantil.
- Watch Party: `notification-service` no participa en chat/watch-party. La sala, chat y sync viven en `gateway` por WebSocket `/watch-party`; se desplego gateway/frontend actualizados y se valido que un usuario Premium crea sala y un usuario Estandar se une.

### Servicios reconstruidos

Solo se reconstruyeron servicios afectados:

- `auth-service:fase3-ba57ae4-20260628-fix2`
- `gateway:fase3-ba57ae4-20260628-fix2`
- `frontend:fase3-ba57ae4-20260628-fix2`
- `playback-service:fase3-ba57ae4-20260628-fix3`

No se reconstruyeron `catalog-rating-service`, `subscription-service` ni `notification-service`.

### Migraciones aplicadas

Se agrego y aplico contra PostgreSQL externo `10.128.0.3`, base `playback_db`:

- `playback_notification_service/service_playback/backend/migrations/001_add_second_stopped_to_playback_history.sql`

La migracion es idempotente: `ADD COLUMN IF NOT EXISTS`, backfill de `second_stopped`, recreacion de `v_continue_watching` y `GRANT` al usuario de app. No borra datos.

### Estado desplegado

Imagenes finales:

- `auth-service`: `ghcr.io/dangal159/quetzal-tv/auth-service:fase3-ba57ae4-20260628-fix2`
- `gateway`: `ghcr.io/dangal159/quetzal-tv/gateway:fase3-ba57ae4-20260628-fix2`
- `frontend`: `ghcr.io/dangal159/quetzal-tv/frontend:fase3-ba57ae4-20260628-fix2`
- `playback-service`: `ghcr.io/dangal159/quetzal-tv/playback-service:fase3-ba57ae4-20260628-fix3`

Todos los deployments principales quedaron `1/1 Running`. Las DB internas siguen en `0/0` como rollback temporal, sin borrar PVCs.

### Pruebas realizadas

- `npm test -- --runInBand`: playback 20/20, gateway 54/54, auth 100/100.
- `npm run build`: playback, gateway, auth y frontend OK.
- `scripts/smoke-tests.cmd http://8.232.127.115`: PASS.
- `scripts/smoke-functional-watch-party.cmd http://8.232.127.115 9da453c6-81f4-421b-aa75-39fe90b14457`: PASS.
- Playback: `secondStopped=137` guardado y devuelto por resume.
- Perfil infantil: creacion de perfil infantil y restricciones `maxAllowedRating=PG13` validadas.
- Watch Party: Premium creo sala, Estandar se unio, chat emitio/recibio y sync `playback:seek` llego al usuario Estandar.
- Logs recientes sin `column does not exist`, `invalid token`, `database does not exist`, `connection refused`, `timeout`, `CrashLoopBackOff` ni error `must be owner`.

### Evidencias nuevas

- `docs/fase3/evidencias/pre-fix-deployments.txt`
- `docs/fase3/evidencias/pre-fix-pods.txt`
- `docs/fase3/evidencias/pre-fix-images.txt`
- `docs/fase3/evidencias/rollback-commands-before-functional-fix.txt`
- `docs/fase3/evidencias/db-schema-after-functional-fix.txt`
- `docs/fase3/evidencias/functional-fix-build-result.txt`
- `docs/fase3/evidencias/functional-fix-push-result.txt`
- `docs/fase3/evidencias/images-after-functional-fix.txt`
- `docs/fase3/evidencias/pods-after-functional-fix.txt`
- `docs/fase3/evidencias/env-critical-after-functional-fix-masked.txt`
- `docs/fase3/evidencias/smoke-functional-watch-party.txt`
- `docs/fase3/evidencias/gateway-logs-after-functional-fix.txt`
- `docs/fase3/evidencias/playback-logs-after-functional-fix.txt`
- `docs/fase3/evidencias/auth-logs-after-functional-fix.txt`
- `docs/fase3/evidencias/logging-pods-after-functional-fix.txt`
- `docs/fase3/evidencias/monitoring-pods-after-functional-fix.txt`
- `docs/fase3/evidencias/elk-health-after-functional-fix.txt`
- `docs/fase3/evidencias/elk-indices-after-functional-fix.txt`

### Rollback

Usar `docs/fase3/evidencias/rollback-commands-before-functional-fix.txt` para volver a las imagenes anteriores con `kubectl set image`. Si solo falla playback, volver exclusivamente `playback-service` a la imagen registrada en ese archivo.

### CI/CD pendiente

No se implemento pipeline CI/CD. Queda listo para automatizar: migraciones idempotentes contra PostgreSQL externo antes del rollout, build/push solo de servicios con cambios, `kubectl set image`, `kubectl rollout status`, `scripts/smoke-tests.cmd` y `scripts/smoke-functional-watch-party.cmd`.

Confirmacion: `general_doc/` no fue modificado.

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

## Browser functional fix final

Fecha: 2026-06-28.

Se corrigieron los fallos funcionales reproducidos desde navegador despues del despliegue `fix2/fix3`.

### Causas raiz

- Watch Party `room not found`: el frontend copiaba/aceptaba principalmente el codigo crudo y el gateway buscaba la sala por coincidencia exacta. Si el invitado pegaba una URL completa, texto copiado o parametros de invitacion, el backend buscaba una key distinta y reportaba sala inexistente. Se agrego normalizacion de `roomId` en gateway y parsing de codigo/URL en frontend. Solo crear sala exige Premium; usuarios Standard pueden unirse a una sala existente.
- Chat y sync: dependian del join correcto al mismo `roomId`. Al corregir la normalizacion, los eventos `room:chat` y `playback:seek` se transmiten entre creador e invitado.
- `401` en catalogo: `GET /catalog` y `/catalog/search` estaban protegidos por JWT aunque el browse publico los usa sin sesion. Se dejaron publicos; rutas personalizadas como recomendaciones siguen protegidas.
- `401/500` en refresh: el gateway renovaba cookie de refresh como cookie de sesion y ademas `POST /auth/refresh` fallaba con body vacio porque accedia `body.refreshToken` cuando `body` era `undefined`. Se fijo expiracion persistente de cookie, acceso seguro a body y fallback desde header `Cookie`.
- `400` en playback resume: gateway requeria `profileId` explicito por body/query/header. Si el frontend no tenia perfil activo persistido, `resume` fallaba. Se guarda el perfil default en login/register y gateway infiere `profileId` desde el JWT cuando no se envia header.
- Offline download `generateKey undefined`: en `http://8.232.127.115` no hay secure context para Web Crypto. El frontend ahora valida `window.isSecureContext`, `crypto` y `crypto.subtle`; si no existen, muestra mensaje controlado y no llama `generateKey`.

### Servicios reconstruidos

- `gateway`: `ghcr.io/dangal159/quetzal-tv/gateway:fase3-ba57ae4-20260628-fix5`
- `frontend`: `ghcr.io/dangal159/quetzal-tv/frontend:fase3-ba57ae4-20260628-fix4`

No se reconstruyeron `auth-service`, `playback-service`, `catalog-rating-service`, `subscription-service` ni `notification-service` en este fix de navegador.

### Estado desplegado

- `auth-service`: `fase3-ba57ae4-20260628-fix2`
- `frontend`: `fase3-ba57ae4-20260628-fix4`
- `gateway`: `fase3-ba57ae4-20260628-fix5`
- `playback-service`: `fase3-ba57ae4-20260628-fix3`
- `catalog-rating-service`, `subscription-service`, `notification-service`: `fase3-ba57ae4-20260628`

### Validaciones realizadas

- `npm test -- --runInBand` en `gateway`: 57 tests OK.
- `npm run build` en `gateway`: OK.
- `npm run build` en `frontend`: OK.
- Docker build/push OK para `gateway` y `frontend`.
- Rollout OK para `frontend` y `gateway`.
- Smoke basico `scripts\smoke-tests.cmd http://8.232.127.115`: OK.
- `GET /api/catalog?page=1&pageSize=40&sortOrder=4`: HTTP 200 sin token.
- Refresh con cookie temporal en memoria: HTTP 201, sin imprimir ni guardar tokens.
- Smoke funcional `scripts\smoke-functional-watch-party.cmd`: Premium crea sala, Standard se une con URL de invitacion, chat llega al creador y sync de seek llega al invitado.
- Playback progress/resume: guarda `secondStopped=137`; resume devuelve el segundo guardado con y sin `X-Profile-Id` explicito.
- Perfil infantil: creacion de perfil child y restricciones `PG13` OK.
- Logs posteriores: sin `room not found` inesperado, sin `generateKey undefined`, sin errores de columnas, sin CrashLoopBackOff/ImagePullBackOff.

### Evidencias

- `docs/fase3/evidencias/pre-browser-fix-images.txt`
- `docs/fase3/evidencias/pre-browser-fix-pods.txt`
- `docs/fase3/evidencias/pre-browser-fix-services.txt`
- `docs/fase3/evidencias/browser-fix-build-result.txt`
- `docs/fase3/evidencias/browser-fix-push-result.txt`
- `docs/fase3/evidencias/browser-fix-build-push-summary.txt`
- `docs/fase3/evidencias/images-after-browser-fix.txt`
- `docs/fase3/evidencias/pods-after-browser-fix.txt`
- `docs/fase3/evidencias/smoke-functional-watch-party.txt`
- `docs/fase3/evidencias/catalog-after-browser-fix.txt`
- `docs/fase3/evidencias/auth-refresh-after-browser-fix.txt`
- `docs/fase3/evidencias/offline-download-http-guard-after-browser-fix.txt`
- `docs/fase3/evidencias/gateway-logs-after-browser-fix.txt`
- `docs/fase3/evidencias/playback-logs-after-browser-fix.txt`
- `docs/fase3/evidencias/frontend-logs-after-browser-fix.txt`
- `docs/fase3/evidencias/auth-logs-after-browser-fix.txt`
- `docs/fase3/evidencias/logging-pods-after-browser-fix.txt`
- `docs/fase3/evidencias/monitoring-pods-after-browser-fix.txt`
- `docs/fase3/evidencias/elasticsearch-health-after-browser-fix.txt`
- `docs/fase3/evidencias/elasticsearch-indices-after-browser-fix.txt`

### Rollback

Rollback selectivo de este fix:

```bash
kubectl set image deployment/gateway gateway=ghcr.io/dangal159/quetzal-tv/gateway:fase3-ba57ae4-20260628-fix2 -n quetxal-tv-prod
kubectl set image deployment/frontend frontend=ghcr.io/dangal159/quetzal-tv/frontend:fase3-ba57ae4-20260628-fix2 -n quetxal-tv-prod
kubectl rollout status deployment/gateway -n quetxal-tv-prod
kubectl rollout status deployment/frontend -n quetxal-tv-prod
```

Rollback conservando el fix inicial de navegador pero quitando solo el ajuste de refresh:

```bash
kubectl set image deployment/gateway gateway=ghcr.io/dangal159/quetzal-tv/gateway:fase3-ba57ae4-20260628-fix4 -n quetxal-tv-prod
kubectl rollout status deployment/gateway -n quetxal-tv-prod
```

### Preparacion para CI/CD

- Construir por paths: `gateway/**` -> gateway, `frontend/**` -> frontend, `playback_notification_service/service_playback/backend/**` -> playback-service, `auth_service/**` -> auth-service.
- Generar tag desde SHA corto y sufijo de ambiente, por ejemplo `fase3-${GITHUB_SHA::7}`.
- Ejecutar migraciones idempotentes contra PostgreSQL externo antes del rollout cuando cambien `migrations/**`.
- Build/push solo de imagenes afectadas a GHCR.
- Deploy con `kubectl set image` por deployment afectado y `kubectl rollout status`.
- Ejecutar `scripts\smoke-tests.cmd` y smoke funcional de Watch Party despues del rollout.
- Rollback con `kubectl set image` al tag anterior guardado en evidencias.
- Secrets requeridos: credencial GHCR, kubeconfig/GKE auth, secretos de DB/JWT existentes en Kubernetes. No guardar secretos reales en el repo.

No se implemento pipeline CI/CD en esta fase.

`general_doc/` no fue modificado. No se hizo `git add`, `git commit` ni `git push`.

## Branch deploy fix/desplieguek8s

Fecha: 2026-06-29.

Se desplego la rama `fix/desplieguek8s`, commit `d132981`, sin hacer commit ni push desde el entorno local.

### Cambios revisados

- Frontend: ajustes de token/refresh, perfil activo, Watch Party invite URL y guard para descarga offline cifrada en HTTP.
- Gateway: ajustes de refresh con body vacio/cookie, catalogo publico, fallback de `profileId` para playback resume y normalizacion de `roomId` en Watch Party.
- Manifests: `k8s/04-frontend-gateway.yaml` agrega `BackendConfig`, `Deployment gateway-watch-party` y `Service gateway-watch-party`; `k8s/05-ingress.yaml` enruta `/watch-party` hacia `gateway-watch-party:3000`.

No existe un YAML nuevo como archivo agregado; el YAML nuevo de gateway esta integrado dentro de `k8s/04-frontend-gateway.yaml`.

### Decision sobre gateway-watch-party

Se aplico el YAML porque no duplica el `Service gateway` existente ni reemplaza el Ingress publico. Crea un deployment separado `gateway-watch-party` con 1 replica para mantener estado de salas WebSocket en memoria, y el Ingress conserva:

- `/api` -> `frontend:80`
- `/docs` -> `gateway:3000`
- `/watch-party` -> `gateway-watch-party:3000`
- `/` -> `frontend:80`

Antes de aplicar se ajusto `gateway` principal a `replicas: 1` para no escalar un componente que tambien monta el servidor WebSocket.

### Imagenes desplegadas

- `ghcr.io/dangal159/quetzal-tv/frontend:branch-d132981-20260629`
- `ghcr.io/dangal159/quetzal-tv/gateway:branch-d132981-20260629`

Deployments actualizados:

- `frontend`
- `gateway`
- `gateway-watch-party`

No se reconstruyeron ni desplegaron otros servicios.

### Validaciones

- `frontend`: `npm run build` OK.
- `gateway`: `npm test -- --runInBand` OK, 57 tests.
- `gateway`: `npm run build` OK.
- Docker build/push OK para frontend y gateway.
- Dry-run OK:
  - `kubectl apply --dry-run=client -f k8s\04-frontend-gateway.yaml`
  - `kubectl apply --dry-run=client -f k8s\05-ingress.yaml`
  - `kubectl apply --dry-run=client -k k8s`
  - `kubectl apply --dry-run=client -k k8s\external-db`
- Se aplicaron solo `k8s\04-frontend-gateway.yaml` y `k8s\05-ingress.yaml` para no tocar DBs internas, jobs ni microservicios no afectados.
- Rollout OK para `frontend`, `gateway` y `gateway-watch-party`.
- Smoke basico `scripts\smoke-tests.cmd http://8.232.127.115`: OK.
- Endpoint `/api/catalog?page=1&pageSize=40`: HTTP 200.
- Smoke funcional Watch Party: Premium crea sala, Standard se une con URL de invitacion, chat OK y sync OK.
- Logs minimos posteriores sin `room not found`, `generateKey undefined`, CrashLoopBackOff ni ImagePullBackOff.

### Evidencias

- `docs/fase3/evidencias/pre-branch-deploy-images.txt`
- `docs/fase3/evidencias/pre-branch-deploy-pods.txt`
- `docs/fase3/evidencias/pre-branch-deploy-deployments.txt`
- `docs/fase3/evidencias/pre-branch-deploy-services.txt`
- `docs/fase3/evidencias/pre-branch-deploy-ingress.txt`
- `docs/fase3/evidencias/rollback-commands-before-branch-deploy.txt`
- `docs/fase3/evidencias/branch-deploy-build-result.txt`
- `docs/fase3/evidencias/branch-deploy-push-result.txt`
- `docs/fase3/evidencias/branch-deploy-images-after.txt`
- `docs/fase3/evidencias/branch-deploy-pods-after.txt`
- `docs/fase3/evidencias/branch-deploy-deployments-after.txt`
- `docs/fase3/evidencias/branch-deploy-services-after.txt`
- `docs/fase3/evidencias/branch-deploy-ingress-after.txt`
- `docs/fase3/evidencias/branch-deploy-endpoints.txt`
- `docs/fase3/evidencias/branch-deploy-gateway-logs.txt`
- `docs/fase3/evidencias/branch-deploy-gateway-watch-party-logs.txt`
- `docs/fase3/evidencias/branch-deploy-frontend-logs.txt`
- `docs/fase3/evidencias/smoke-functional-watch-party.txt`

### Rollback

Rollback a las imagenes previas:

```bash
kubectl set image deployment/frontend frontend=ghcr.io/dangal159/quetzal-tv/frontend:fase3-ba57ae4-20260628-fix4 -n quetxal-tv-prod
kubectl set image deployment/gateway gateway=ghcr.io/dangal159/quetzal-tv/gateway:fase3-ba57ae4-20260628-fix5 -n quetxal-tv-prod
kubectl rollout status deployment/frontend -n quetxal-tv-prod
kubectl rollout status deployment/gateway -n quetxal-tv-prod
```

Si se requiere revertir el split de Watch Party, eliminar `gateway-watch-party`, su Service y BackendConfig, y restaurar `/watch-party` del Ingress hacia `gateway:3000` usando la revision previa del manifest.

### Nota para CI/CD

- Cambios en `frontend/**` deben construir y desplegar solo `frontend`.
- Cambios en `gateway/**` deben ejecutar tests/build y desplegar `gateway`.
- Cambios en `k8s/04-frontend-gateway.yaml` o `k8s/05-ingress.yaml` deben ejecutar dry-run especifico y dry-run de `k8s`.
- El deploy debe aplicar manifiestos afectados y luego `kubectl rollout status` de `frontend`, `gateway` y `gateway-watch-party` cuando aplique.
- Smoke post-deploy: `scripts\smoke-tests.cmd`, endpoints HTTP y `scripts\smoke-functional-watch-party.cmd`.
- Rollback: usar imagenes previas capturadas en `rollback-commands-before-branch-deploy.txt`.

No se implemento CI/CD.

## Companion deploy add logs

Fecha: 2026-06-29.

Se desplego la rama `fix/desplieguek8s`, commit `6dff89c`, sin ejecutar pruebas funcionales, smoke tests, Locust ni tests unitarios.

### Cambios detectados

Cambios nuevos respecto al despliegue anterior `d132981`:

- `frontend/src/pages/WatchPage.tsx`
- `gateway/src/watch-party/watch-party.service.ts`

Servicios afectados:

- `frontend`
- `gateway`

No se reconstruyeron otros servicios.

### YAML gateway

El YAML relacionado con gateway esta en `k8s/04-frontend-gateway.yaml`; conserva:

- `gateway` con 1 replica.
- `gateway-watch-party` con 1 replica.
- `BackendConfig watch-party-backend-config`.
- `imagePullSecrets`.
- Tags fijos, sin `latest`.

`k8s/05-ingress.yaml` mantiene `/watch-party` hacia `gateway-watch-party:3000`. No se detecto duplicacion peligrosa de `Service gateway` ni de Ingress.

Se valido con dry-run:

```bash
kubectl apply --dry-run=client -f k8s\04-frontend-gateway.yaml
kubectl apply --dry-run=client -f k8s\05-ingress.yaml
kubectl apply --dry-run=client -k k8s
kubectl apply --dry-run=client -k k8s\external-db
```

### Imagenes desplegadas

Tag usado: `companion-6dff89c-20260629`.

- `ghcr.io/dangal159/quetzal-tv/frontend:companion-6dff89c-20260629`
- `ghcr.io/dangal159/quetzal-tv/gateway:companion-6dff89c-20260629`

Deployments actualizados:

- `frontend`
- `gateway`
- `gateway-watch-party`

### Estado final

- `frontend`: `2/2`, Running.
- `gateway`: `1/1`, Running.
- `gateway-watch-party`: `1/1`, Running.
- DBs internas siguen en `0/0`.

### Evidencias

- `docs/fase3/evidencias/pre-companion-deploy-images.txt`
- `docs/fase3/evidencias/pre-companion-deploy-pods.txt`
- `docs/fase3/evidencias/pre-companion-deploy-deployments.txt`
- `docs/fase3/evidencias/rollback-commands-before-companion-deploy.txt`
- `docs/fase3/evidencias/companion-deploy-build-result.txt`
- `docs/fase3/evidencias/companion-deploy-push-result.txt`
- `docs/fase3/evidencias/companion-deploy-images-after.txt`
- `docs/fase3/evidencias/companion-deploy-pods-after.txt`
- `docs/fase3/evidencias/companion-deploy-deployments-after.txt`
- `docs/fase3/evidencias/companion-deploy-services-after.txt`
- `docs/fase3/evidencias/companion-deploy-ingress-after.txt`

### Rollback

```bash
kubectl set image deployment/frontend frontend=ghcr.io/dangal159/quetzal-tv/frontend:branch-d132981-20260629 -n quetxal-tv-prod
kubectl set image deployment/gateway gateway=ghcr.io/dangal159/quetzal-tv/gateway:branch-d132981-20260629 -n quetxal-tv-prod
kubectl set image deployment/gateway-watch-party gateway=ghcr.io/dangal159/quetzal-tv/gateway:branch-d132981-20260629 -n quetxal-tv-prod
kubectl rollout status deployment/frontend -n quetxal-tv-prod
kubectl rollout status deployment/gateway -n quetxal-tv-prod
kubectl rollout status deployment/gateway-watch-party -n quetxal-tv-prod
```

No se ejecuto `git add`, `git commit` ni `git push`. `general_doc/` no fue modificado.

## Arquitectura VM APP + GKE

Fecha: 2026-06-29.

Se preparo la arquitectura requerida para calificacion con tres componentes:

- GKE `quetxal-tv-release`: ejecuta la app en Kubernetes, sin bases activas en el kustomization principal.
- VM BD `instance-20260609-081520`: conserva PostgreSQL externo en Docker con IP privada `10.128.0.3`.
- VM APP propuesta `quetxal-tv-app-vm`: ejecuta el proyecto completo con Docker Compose y se conecta a la VM BD por red privada.

### Terraform

- Se agrego `infra/terraform/modules/compute-app`.
- Se agrego service account `quetxal-tv-app`.
- Se agrego firewall HTTP/HTTPS para tag `quetxal-app-vm`.
- Outputs nuevos: `app_vm_name`, `app_vm_external_ip`, `app_vm_internal_ip`, `db_vm_internal_ip`, `app_service_account_email`.
- `terraform fmt` y `terraform validate` OK.
- `terraform plan` se guardo en evidencias, pero muestra recursos existentes como `to add` porque el estado local no esta conectado/importado. No ejecutar `apply` antes de revisar/importar estado.

### Kubernetes

- `k8s/kustomization.yaml` ya no incluye PVCs, deployments de DB ni job de setup de DB.
- Se agrego `k8s/external-db-runtime-patch.yaml` para que workloads lean DB externa desde `quetxal-external-db-config` y `quetxal-external-db-secrets`.
- El deploy por tag crea ConfigMap/Secret desde GitHub Secrets antes del apply.
- Se mantiene Ingress GKE y HTTPS `https://8.232.127.115.nip.io`.

### Docker Compose VM APP

- `docker-compose.cloud.yml` despliega app completa sin bases transaccionales.
- Servicios: frontend, gateway, gateway-watch-party, auth, catalog, subscription, playback, notification, redis y reverse-proxy.
- `.env.cloud.example` contiene placeholders; el `.env` real debe generarse fuera de Git.
- Reverse proxy publica HTTP 80 y reserva 443 para TLS.

### Ansible

- `infra/ansible/playbooks/provision-app-vm.yml`: prepara VM APP con Docker, Compose plugin, node_exporter y directorio `/opt/quetxal-tv`.
- `infra/ansible/playbooks/deploy-app-vm.yml`: copia compose/config, genera `.env` runtime, hace login GHCR y levanta stack.
- `infra/ansible/playbooks/provision-db-vm.yml`: observabilidad para VM BD sin desplegar app ni tocar PostgreSQL.
- `ansible-playbook` no esta instalado localmente, por lo que syntax-check queda pendiente en Linux/runner.

### CI/CD

- `cd-develop.yml`: push a `develop` despliega VM APP con tag `develop-<sha>`.
- `release.yml`: tag `v*` despliega GKE con tag inmutable.
- `ci.yml` se habilito como workflow reutilizable.
- No se usan tags Docker `latest`.

### Observabilidad

- `node_exporter` preparado para VM APP y VM BD.
- Filebeat preparado opt-in para enviar logs Docker/PostgreSQL a Logstash privado.
- `postgres_exporter` preparado opt-in para VM BD.

### Evidencias nuevas

- `docs/fase3/evidencias/pre-vm-app-change-status.txt`
- `docs/fase3/evidencias/checklist-calificacion-vm-k8s.md`
- `docs/fase3/evidencias/terraform-vm-app-plan.txt`
- `docs/fase3/evidencias/terraform-vm-app-validate.txt`
- `docs/fase3/evidencias/terraform-vm-app-fmt.txt`
- `docs/fase3/evidencias/ansible-vm-app-syntax.txt`
- `docs/fase3/evidencias/docker-compose-cloud-config.txt`
- `docs/fase3/evidencias/docker-compose-cloud-services.txt`
- `docs/fase3/evidencias/k8s-no-internal-db-dry-run.txt`
- `docs/fase3/evidencias/k8s-exposure-db-check.txt`
- `docs/fase3/evidencias/observability-vm-plan.md`

No se ejecuto `terraform apply`, no se desplego VM APP real y no se ejecuto deploy GKE. No se ejecuto `git add`, `git commit` ni `git push`. `general_doc/` no fue modificado.

## HTTPS nip.io con cert-manager

Fecha: 2026-06-29.

Se habilito HTTPS real para el Ingress GKE nativo `quetxal-ingress` en `quetxal-tv-prod` usando el dominio `8.232.127.115.nip.io`, cert-manager `v1.20.3` y Let’s Encrypt.

### Cambios aplicados

- cert-manager no existia; se instalo desde `https://github.com/cert-manager/cert-manager/releases/download/v1.20.3/cert-manager.yaml`.
- Se crearon Issuer namespaced:
  - `letsencrypt-staging`
  - `letsencrypt-production`
- `k8s/05-ingress.yaml` conserva `kubernetes.io/ingress.class: gce`, HTTP habilitado y la IP publica existente `8.232.127.115`.
- Se agrego TLS para `8.232.127.115.nip.io` con Secret final `quetxal-tls-production`.
- Se agrego regla host `8.232.127.115.nip.io` preservando rutas:
  - `/api` -> `frontend:80` porque el frontend Nginx hace proxy-strip hacia gateway.
  - `/docs` -> `gateway:3000`.
  - `/watch-party` -> `gateway-watch-party:3000`.
  - `/` -> `frontend:80`.
- Para GKE se agregaron anotaciones de compatibilidad HTTP-01:
  - `acme.cert-manager.io/http01-edit-in-place: "true"`
  - `cert-manager.io/issue-temporary-certificate: "true"`
- Se actualizo CORS del bucket `gs://quetxal-tv-media-project-4b24b3bf-1e2c-41b8-b73` con `https://8.232.127.115.nip.io`.

### Resultado

- Staging: emitido y validado antes de production.
- Production: Order valido, Certificate `quetxal-tls-production` listo y `curl.exe -I https://8.232.127.115.nip.io` responde `HTTP/1.1 200 OK` sin `-k`.
- URL final: `https://8.232.127.115.nip.io`.
- HTTP temporal sigue habilitado para renovaciones HTTP-01.
- No se reconstruyeron imagenes.
- No se modifico frontend/gateway productivo; solo se detecto un hardcode HTTP en un test.
- `gateway-watch-party` se mantuvo en 1 replica.

### Validacion navegador

El navegador integrado cargo `https://8.232.127.115.nip.io/` con titulo `Quetzal TV`. Su runtime de evaluacion no expone `window.isSecureContext`, `window.crypto` ni `navigator`, por lo que no fue posible validar `window.isSecureContext` ni `crypto.subtle` desde ese evaluador. Queda pendiente una prueba manual en navegador real:

```js
window.isSecureContext
!!window.crypto?.subtle
```

### Evidencias HTTPS

- `docs/fase3/evidencias/cert-manager-pods.txt`
- `docs/fase3/evidencias/pre-https-ingress.txt`
- `docs/fase3/evidencias/pre-https-ingress-yaml.txt`
- `docs/fase3/evidencias/issuer-staging.txt`
- `docs/fase3/evidencias/ingress-https-staging-applied.txt`
- `docs/fase3/evidencias/certificate-staging.txt`
- `docs/fase3/evidencias/certmanager-challenges-staging.txt`
- `docs/fase3/evidencias/https-staging-curl.txt`
- `docs/fase3/evidencias/certificate-production.txt`
- `docs/fase3/evidencias/https-production-curl.txt`
- `docs/fase3/evidencias/ingress-https-production-final.txt`
- `docs/fase3/evidencias/ingress-https-production-final.yaml.txt`
- `docs/fase3/evidencias/gcs-cors-https-nipio.txt`
- `docs/fase3/evidencias/https-final-validation.txt`
- `docs/fase3/evidencias/rollback-https-nipio.txt`

No se ejecuto `git add`, `git commit` ni `git push`. `general_doc/` no fue modificado.
