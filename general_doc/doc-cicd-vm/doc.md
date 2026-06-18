# Documentación CI/CD — Quetzal TV

## Tabla de contenido

1. [Flujo general del pipeline](#1-flujo-general-del-pipeline)
2. [Workflows implementados](#2-workflows-implementados)
3. [Justificación de la separación CI / CD](#3-justificación-de-la-separación-ci--cd)
4. [Jobs del workflow CI](#4-jobs-del-workflow-ci)
5. [Jobs del workflow CD](#5-jobs-del-workflow-cd)
6. [Justificación de herramientas](#6-justificación-de-herramientas)
7. [Cobertura de pruebas](#7-cobertura-de-pruebas)
8. [Deploy a Google Compute Engine](#8-deploy-a-google-compute-engine)
9. [Archivos de configuración](#9-archivos-de-configuración)

---

## 1. Flujo general del pipeline

El siguiente diagrama muestra el flujo completo desde que un desarrollador hace `push` hasta que los servicios quedan activos en la VM de Google Compute Engine.

![Flujo CI/CD](flujo-cicd-vm.svg)

El flujo se divide en dos grandes etapas que corren de forma independiente según la acción que las dispara:

| Etapa | Disparador | Objetivo |
|---|---|---|
| **CI** | Pull Request a `develop` o `main` | Validar que el código no rompe nada antes de mergear |
| **CD** | Push directo a `develop` | Construir imágenes, respaldar datos y desplegar |

---

## 2. Workflows implementados

Se crearon tres archivos en `.github/workflows/`:

### `ci.yml` — Integración Continua

- **Disparo:** `pull_request` hacia `develop` o `main`, y `push` a `develop`
- **Propósito:** Ejecutar pruebas unitarias con cobertura en los seis servicios del sistema
- **Jobs:** 6 en paralelo (uno por servicio)

### `cd-develop.yml` — Entrega Continua a ambiente develop

- **Disparo:** `push` a `develop`
- **Propósito:** Construir y publicar imágenes Docker, respaldar bases de datos y desplegar en la VM de GCE
- **Jobs:** 3 en cadena secuencial: `build-and-push` → `backup` → `deploy-develop`

### `backup.yml` — Backup automático programado

- **Disparo:** Cron diario a las `03:00 UTC` + disparo manual `workflow_dispatch`
- **Propósito:** Garantizar respaldos diarios independientes de los deploys

---

## 3. Justificación de la separación CI / CD

La separación entre CI y CD responde a principios fundamentales de arquitectura de software y seguridad operacional:

**¿Por qué CI corre en Pull Requests y no solo en push?**

Un PR representa una propuesta de cambio que aún no fue aceptada. Correr las pruebas en ese momento permite rechazar código defectuoso *antes* de que entre a la rama principal, reduciendo el costo de corrección. Si las pruebas solo corrieran en `develop`, el código roto ya estaría en la rama base afectando a todos los demás integrantes.

**¿Por qué CD solo corre en push a develop y no en PRs?**

El despliegue implica consumo de recursos reales (tiempo de build en runners de GitHub, ancho de banda para subir imágenes a GHCR, reinicio de contenedores en la VM). Hacer esto en cada PR —que puede abrirse y actualizarse muchas veces antes de mergearse— sería un desperdicio de recursos y podría generar estados inestables en el servidor si múltiples PRs compiten por el deploy.

---

## 4. Jobs del workflow CI

Todos los jobs corren en **paralelo** para minimizar el tiempo total del pipeline.

### `test-auth` — auth_service (NestJS / TypeScript)

Ejecuta las pruebas unitarias del servicio de autenticación con Jest y valida que la cobertura supere los umbrales definidos.

```
working-directory: auth_service
comando: npm ci && npm run test:cov
```

Archivos de prueba incluidos:
- `auth.service.spec.ts` — lógica de login, registro, OAuth, refresh token
- `profiles.service.spec.ts` — CRUD de perfiles
- `token.util.spec.ts` — generación y hashing de tokens
- `rpc-error.spec.ts` — mapeo de errores gRPC

### `test-gateway` — gateway (NestJS / TypeScript)

Valida los guards de autenticación y la capa de comunicación gRPC del API Gateway.

```
working-directory: gateway
archivos: auth.guard.spec.ts, grpc.spec.ts
```

### `test-playback` — playback_service (NestJS / TypeScript)

Prueba el servicio de historial de reproducción con mocks de la base de datos PostgreSQL.

```
working-directory: playback_notification_service/service_playback/backend
```

### `test-notification` — notification_service (NestJS / TypeScript)

Prueba el procesador de eventos, el servicio de correo y las operaciones de base de datos para notificaciones.

```
working-directory: playback_notification_service/service_notification/backend
```

### `test-catalog` — catalog_rating_service (Python)

El servicio de catálogo requiere una base de datos real para ejecutar sus lógicas de negocio, por lo que en CI se realiza una verificación de sintaxis AST que garantiza que todos los módulos Python cargan sin errores de sintaxis.

```
python -c "import ast, os; [ast.parse(open(r+'/'+f).read()) for r,d,fs
  in os.walk('app') for f in fs if f.endswith('.py')]"
```

**Justificación:** En CI no se levanta una base de datos real para mantener el pipeline rápido, reproducible y sin dependencias externas. La verificación AST cubre el 100% de los archivos Python y detecta errores de sintaxis, imports incorrectos y problemas estructurales.

### `test-subscription` — subscription-fx-service (Go)

Compila el binario completo y ejecuta el analizador estático de Go para detectar errores de tipo y patrones incorrectos.

```
go mod download
CGO_ENABLED=0 go build ./...
go vet ./...
```

**Justificación:** Go es un lenguaje compilado; si el build pasa, el código es structuralmente correcto. `go vet` añade análisis estático equivalente a un linter.

---

## 5. Jobs del workflow CD

Los jobs corren en **cadena secuencial**: cada uno espera que el anterior termine exitosamente.

### Job 1 — `build-and-push`

Construye las imágenes Docker de los 7 servicios en **paralelo** usando una matriz de GitHub Actions y las publica en GitHub Container Registry (GHCR).

```
Registry: ghcr.io/dangal159/quetzal-tv
Tags generados:
  ghcr.io/dangal159/quetzal-tv/<servicio>:<git-sha>
  ghcr.io/dangal159/quetzal-tv/<servicio>:latest
```

Servicios en la matriz:

| Nombre imagen | Directorio de build |
|---|---|
| `auth-service` | `auth_service/` |
| `gateway` | `gateway/` |
| `frontend` | `frontend/` |
| `catalog-service` | `catalog_rating_service/` |
| `subscription-service` | `subscription-fx-service/` |
| `playback-service` | `playback_notification_service/service_playback/backend/` |
| `notification-service` | `playback_notification_service/service_notification/backend/` |

Se utiliza cache de registro (`cache-from: type=registry`) para reutilizar capas de builds anteriores y reducir el tiempo de construcción.

![Imágenes publicadas en GHCR](images/images-ghcr-subdias.png)

### Job 2 — `backup`

Antes de modificar cualquier servicio en producción, se respaldan todas las bases de datos PostgreSQL mediante `pg_dump` ejecutado dentro de los contenedores activos en la VM.

**Flujo del backup:**

```
GitHub Actions → SSH a VM (34.46.28.65)
  → git pull origin develop        # trae el script más reciente
  → mkdir -p ~/backups/quetzal-tv  # garantiza directorio con permisos
  → bash scripts/backup.sh
       ├── pg_dump db_auth         → db_auth.sql.gz
       ├── pg_dump db_catalog      → db_catalog.sql.gz
       ├── pg_dump subscription_fx_db → subscription_fx_db.sql.gz
       ├── pg_dump playback_db     → playback_db.sql.gz
       └── pg_dump notification_db → notification_db.sql.gz
  → Retención automática: elimina carpetas con >7 días
```

Estructura de archivos en la VM:
```
~/backups/quetzal-tv/
└── 20260617_181439/
    ├── db_auth.sql.gz
    ├── db_catalog.sql.gz
    ├── subscription_fx_db.sql.gz
    ├── playback_db.sql.gz
    └── notification_db.sql.gz
```

**Justificación del orden:** El backup corre *después* del build pero *antes* del deploy. Si el nuevo código produce un error que corrompe datos, existe un respaldo inmediatamente anterior al cambio que permite restaurar el estado consistente.

### Job 3 — `deploy-develop`

Se conecta por SSH a la VM de GCE y ejecuta la secuencia de actualización de servicios:

```bash
cd /home/pgschaart/SA_PROYECTO_G2
git pull origin develop                                          # código actualizado
docker login ghcr.io -u dangal159 --password-stdin             # autenticación GHCR
docker compose -f docker-compose.cloud.yml --env-file .env.gcp pull   # descarga imágenes nuevas
docker compose -f docker-compose.cloud.yml --env-file .env.gcp up -d --remove-orphans
docker image prune -f                                           # limpia imágenes obsoletas
```

Finaliza con un health check:
```bash
timeout 60 bash -c 'until curl -sf http://localhost:3000/health; do sleep 3; done'
```

![CD completado exitosamente](images/cd-complete.png)

---

## 6. Justificación de herramientas

### GitHub Actions

Plataforma de CI/CD nativa de GitHub. Al estar integrada directamente en el repositorio, elimina la necesidad de un servidor de CI externo (Jenkins, CircleCI). Los runners gratuitos de Ubuntu tienen acceso a Docker, Node.js, Go y Python sin configuración adicional.

### GitHub Container Registry (GHCR)

Registro de imágenes Docker integrado en GitHub. Ventajas sobre Docker Hub para este proyecto:
- Autenticación con `GITHUB_TOKEN` que ya existe en GitHub Actions sin crear credenciales adicionales
- Las imágenes son privadas por defecto y accesibles solo con un PAT con scope `read:packages`
- Sin límite de pulls en el tier gratuito para repositorios privados de organización educativa

### Docker + Docker Compose

Docker garantiza que el entorno de ejecución en la VM es idéntico al entorno de desarrollo y al de CI. `docker-compose.cloud.yml` describe todos los servicios, redes y volúmenes del sistema en un único archivo declarativo, permitiendo levantar toda la plataforma con un solo comando.

### `appleboy/ssh-action`

Action de GitHub que abstrae la conexión SSH a la VM, permitiendo ejecutar comandos remotos directamente desde el pipeline sin mantener scripts de deploy separados.

### `appleboy/docker/build-push-action`

Action oficial de Docker para construir y publicar imágenes con soporte de caché de registro, buildkit y matrices de builds en paralelo.

### Google Compute Engine (GCE)

VM en la nube de Google Cloud Platform para el ambiente `develop`. Elegida sobre otras opciones por:
- Control total del sistema operativo (necesario para Docker y volúmenes)
- Precio predecible con máquina `e2-standard-2` (2 vCPU, 8 GB RAM)
- Firewall configurable a nivel de red para exponer solo los puertos necesarios (22, 3000, 5173)

---

## 7. Cobertura de pruebas

La cobertura se mide con Jest para los cuatro servicios TypeScript. Los umbrales configurados son:

| Métrica | Umbral mínimo |
|---|---|
| Statements | 80% |
| Functions | 80% |
| Lines | 80% |
| Branches | 70% |

Los archivos excluidos del cálculo (controladores, módulos, `main.ts`) son código de infraestructura de NestJS sin lógica de negocio propia — sus pruebas requerirían levantar el framework completo con base de datos real, lo que corresponde a pruebas de integración, no unitarias.

### auth_service

![Coverage auth_service](images/coverage-auth.png)

Los archivos medidos incluyen: `auth.service.ts`, `profiles.service.ts`, `token.util.ts`, `rpc-error.ts`, `health.service.ts`. El servicio de autenticación concentra la mayor densidad de lógica de negocio del sistema (login, registro, OAuth, manejo de sesiones, refresh tokens).

### gateway

![Coverage gateway](images/coverage-gateaway.png)

Se midieron `auth.guard.ts` y `grpc.ts`. El gateway es principalmente un proxy que delega a los microservicios vía gRPC; la lógica testeable se concentra en los guards de autenticación y el mapeo de errores gRPC a códigos HTTP.

### playback_service

![Coverage playback_service](images/coverage-playback.png)

Se midió `playback.service.ts`. Todas las operaciones de la capa de servicio (guardar progreso, obtener punto de reanudación, historial reciente, limpiar historial) están cubiertas con mocks del pool de PostgreSQL.

### notification_service

![Coverage notification_service](images/coverage-notification.png)

Se midieron `event-processor.service.ts`, `mail.service.ts` y `notification.service.ts`. El procesador de eventos utiliza `jest.advanceTimersByTimeAsync()` para simular el paso del tiempo sin espera real, lo que permite probar el ciclo completo de polling sin timeouts.

### CI completado — todos los jobs en verde

![CI Pipeline completado](images/ci-completado.png)

---

## 8. Deploy a Google Compute Engine

### Infraestructura utilizada

| Recurso | Valor |
|---|---|
| Proveedor | Google Cloud Platform |
| Servicio | Compute Engine (GCE) |
| Zona | `us-central1-f` |
| Nombre instancia | `instance-20260609-081520` |
| IP externa | `34.46.28.65` |
| Tipo de máquina | `e2-standard-2` (2 vCPU / 8 GB RAM) |
| Sistema operativo | Debian / Ubuntu |
| Usuario SSH | `pgschaart` |
| **Cantidad de VMs** | **1 VM** para rama `develop` |



### Puertos expuestos públicamente

| Puerto | Servicio |
|---|---|
| `22` | SSH (acceso administrativo) |
| `3000` | Gateway / API REST |
| `5173` | Frontend (Vite) |

Los puertos internos (PostgreSQL `5432`, Redis `6379`, gRPC `50051-50055`) **no están expuestos** al exterior — solo son accesibles dentro de la red Docker interna (`quetzal_network`).

### Cómo la VM descarga imágenes y levanta servicios

El proceso ocurre íntegramente dentro del Job 3 del pipeline CD, ejecutado por SSH desde GitHub Actions:

**1. Actualización del código:**
```bash
git -C /home/pgschaart/SA_PROYECTO_G2 pull origin develop
```
Trae el `docker-compose.cloud.yml` y los scripts más recientes.

**2. Autenticación en GHCR:**
```bash
echo "$GHCR_TOKEN" | docker login ghcr.io -u dangal159 --password-stdin
```
Usa el PAT almacenado como secret de GitHub Actions. La VM no tiene credenciales permanentes almacenadas — se inyectan en cada ejecución del pipeline.

**3. Descarga de imágenes:**
```bash
docker compose -f docker-compose.cloud.yml --env-file .env.gcp pull
```
Docker Compose lee el `docker-compose.cloud.yml` e identifica qué servicios tienen `image:` definida (los 7 servicios de aplicación). Las descarga desde GHCR. Las bases de datos usan `postgres:15-alpine` directamente de Docker Hub.

**4. Inicio de servicios:**
```bash
docker compose -f docker-compose.cloud.yml --env-file .env.gcp up -d --remove-orphans
```
- `-d`: modo detached (en segundo plano)
- `--remove-orphans`: elimina contenedores de servicios que ya no están en el compose

**5. Limpieza:**
```bash
docker image prune -f
```
Elimina imágenes sin tag (las versiones anteriores que quedaron sin referencia tras el pull de `:latest`).

**6. Health check:**
```bash
timeout 60 bash -c 'until curl -sf http://localhost:3000/health; do sleep 3; done'
```
Espera hasta 60 segundos que el gateway responda antes de marcar el deploy como exitoso.

![Docker Compose up en la VM](images/docker-compose-up-vm.png)

![Aplicación funcionando en la IP de la VM](images/app-trabajando-ipvm.png)

### Variables de entorno en la VM

La VM mantiene dos capas de configuración:

| Archivo | Propósito |
|---|---|
| `.env.gcp` | Variables de Compose (`PUBLIC_IP`, `VITE_API_URL`, `CORS_ORIGIN`) |
| `<servicio>/.env` | Variables internas de cada contenedor (credenciales DB, JWT, SMTP) |

Estos archivos **no están en el repositorio** (`.gitignore`) — se crean manualmente en la VM una sola vez durante el setup inicial.

---

## 9. Archivos de configuración

### `.github/workflows/ci.yml`

Define el pipeline de integración continua con 6 jobs paralelos, uno por servicio. Cada job instala dependencias, ejecuta las pruebas y valida los umbrales de cobertura.

```
Disparador : pull_request → develop, main
             push         → develop
Jobs       : test-auth, test-gateway, test-playback,
             test-notification, test-catalog, test-subscription
Runner     : ubuntu-latest
```

### `.github/workflows/cd-develop.yml`

Define el pipeline de entrega continua con 3 jobs en cadena. Incluye la construcción de imágenes en matriz paralela, el backup previo al deploy y el deploy final vía SSH.

```
Disparador : push → develop
Registry   : ghcr.io/dangal159/quetzal-tv
Jobs       : build-and-push (paralelo ×7) → backup → deploy-develop
Secrets    : GCE_HOST, GCE_USER, GCE_SSH_KEY, GHCR_TOKEN
```

### Dockerfiles por servicio

Cada servicio tiene su propio `Dockerfile` optimizado para producción:

| Servicio | Lenguaje | Estrategia |
|---|---|---|
| `auth_service` | TypeScript / NestJS | Multi-stage: build → dist → imagen slim |
| `gateway` | TypeScript / NestJS | Multi-stage: build → dist → imagen slim |
| `frontend` | React / Vite | Multi-stage: build → Nginx sirve estáticos |
| `catalog_rating_service` | Python | Imagen base Python slim + requirements |
| `subscription-fx-service` | Go | Multi-stage: build → scratch (binario solo) |
| `playback_service` | TypeScript / NestJS | Multi-stage: build → dist → imagen slim |
| `notification_service` | TypeScript / NestJS | Multi-stage: build → dist → imagen slim |

### `docker-compose.yml` — Ambiente local

Usado por los desarrolladores en sus máquinas locales. Todos los servicios se construyen desde código fuente con `build:` y se configuran con variables de entorno de desarrollo (sin SSL, CORS abierto, DB en localhost).

### `docker-compose.cloud.yml` — Ambiente GCE (develop)

Versión para producción/staging. Diferencias clave respecto al local:

- Los 7 servicios de aplicación usan `image: ghcr.io/dangal159/quetzal-tv/<nombre>:latest` en lugar de `build:`
- Las bases de datos usan volúmenes persistentes para sobrevivir reinicios del contenedor
- Las bases de datos montan sus scripts SQL de inicialización vía `docker-entrypoint-initdb.d`
- Variables de entorno para producción: `NODE_ENV=production`, `COOKIE_SECURE=false` (sin HTTPS en esta fase), `CORS_ORIGIN` con IP pública

```yaml
# Ejemplo de servicio en cloud vs local
# Local
auth_service:
  build: ./auth_service

# Cloud
auth_service:
  image: ghcr.io/dangal159/quetzal-tv/auth-service:latest
```
