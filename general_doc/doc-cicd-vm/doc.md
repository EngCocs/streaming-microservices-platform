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
# 10. Arquitectura del Clúster

## 10.1 Distribución física del clúster

El despliegue de **Quetxal TV** se ejecuta sobre un clúster de **Google Kubernetes Engine (GKE)** denominado `quetxal-tv-release`, ubicado en la zona `us-central1-f`. El clúster funciona como la infraestructura de orquestación para los servicios backend, frontend, bases de datos, Redis y componentes de entrada HTTP.

La arquitectura física está compuesta por nodos de Kubernetes administrados por GKE. Cada nodo actúa como una máquina de trabajo donde Kubernetes programa los Pods de la aplicación. En la configuración actual se utilizan nodos dentro del pool por defecto del clúster, distribuyendo los Pods entre ellos para evitar concentrar todos los servicios en una sola instancia.

A nivel operativo, Kubernetes decide en qué nodo colocar cada Pod según la disponibilidad de CPU, memoria y las restricciones definidas en los manifiestos. Esto permite que los microservicios puedan reiniciarse o moverse entre nodos sin cambiar la forma en que se comunican, ya que el descubrimiento interno se realiza mediante objetos `Service`.

## 10.2 Distribución lógica del clúster

La aplicación se despliega dentro del namespace:

```text
quetxal-tv-prod
```

Este namespace permite aislar los objetos de producción del resto de recursos del clúster. Dentro de este espacio se agrupan los siguientes componentes:

* Frontend React servido con Nginx.
* API Gateway desarrollado en TypeScript/NestJS.
* Microservicio de autenticación.
* Microservicio de catálogo y calificaciones.
* Microservicio de suscripciones y tipo de cambio.
* Microservicio de reproducción.
* Microservicio de notificaciones.
* Bases de datos PostgreSQL.
* Redis.
* Job de inicialización de base de datos.
* Ingress para exposición externa HTTP.

La distribución lógica sigue una arquitectura de microservicios, donde el usuario externo no accede directamente a los microservicios internos. El tráfico entra por el `Ingress`, llega al frontend y al API Gateway, y desde allí se enruta hacia los servicios internos mediante comunicación HTTP o gRPC.

## 10.3 Asignación de recursos de CPU y memoria por Pod

Los Pods de aplicación utilizan asignación explícita de recursos mediante `requests` y `limits`. Esto permite que Kubernetes pueda programar los Pods de forma predecible y evitar que un servicio consuma todos los recursos del nodo.

La estructura general aplicada a los Pods de aplicación es:

```yaml
resources:
  requests:
    cpu: 100m
    memory: 128Mi
  limits:
    cpu: 250m
    memory: 256Mi
```

En esta configuración:

* `requests.cpu: 100m` indica que el Pod solicita al menos 0.1 CPU.
* `requests.memory: 128Mi` indica que el Pod necesita al menos 128 MiB de memoria.
* `limits.cpu: 250m` limita el uso máximo a 0.25 CPU.
* `limits.memory: 256Mi` limita el uso máximo de memoria a 256 MiB.

Esta política evita sobreconsumo de recursos y permite mantener estabilidad durante escenarios de carga moderada, reinicios o despliegues progresivos.

## 10.4 Mapeo de microservicios por Pod

La solución se divide en Pods especializados según responsabilidad funcional.

| Componente               | Tecnología principal | Tipo de Pod                     | Responsabilidad                                                    |
| ------------------------ | -------------------- | ------------------------------- | ------------------------------------------------------------------ |
| `frontend`               | React + Nginx        | Deployment                      | Servir la aplicación web y enrutar `/api` hacia el gateway         |
| `gateway`                | TypeScript / NestJS  | Deployment                      | Exponer API HTTP pública y comunicarse con microservicios internos |
| `auth-service`           | TypeScript / NestJS  | Deployment                      | Registro, login, perfiles y validación de usuarios                 |
| `catalog-rating-service` | Python               | Deployment                      | Catálogo, búsqueda, detalle de contenido y calificaciones          |
| `subscription-service`   | Go                   | Deployment                      | Planes, suscripciones, conversión de moneda y cache Redis          |
| `playback-service`       | TypeScript           | Deployment                      | Progreso de reproducción y contenido reciente                      |
| `notification-service`   | TypeScript           | Deployment                      | Notificaciones por registro, recibos, contenido y correo           |
| `db-server`              | PostgreSQL           | Deployment/Pod de base de datos | Base de datos principal para auth y catálogo                       |
| `subscription-db`        | PostgreSQL           | Deployment/Pod de base de datos | Base de datos de suscripciones                                     |
| `playback-db`            | PostgreSQL           | Deployment/Pod de base de datos | Base de datos de reproducción                                      |
| `notification-db`        | PostgreSQL           | Deployment/Pod de base de datos | Base de datos de notificaciones                                    |
| `redis`                  | Redis                | Deployment/Pod                  | Cache de tipo de cambio y datos temporales                         |

## 7.5 Interacción con herramientas perimetrales

La interacción externa inicia en el `Ingress`, que recibe el tráfico HTTP público. El Ingress enruta las solicitudes de la siguiente manera:

```text
Usuario externo
    ↓
Ingress
    ↓
Frontend Nginx
    ↓
/api/* → API Gateway
    ↓
Microservicios internos por ClusterIP/gRPC
```

El frontend sirve la SPA de React y usa Nginx como proxy para las rutas `/api`. El API Gateway concentra las rutas públicas y protege las operaciones mediante autenticación y validación de roles. Los microservicios internos no se exponen directamente al exterior.

El API Gateway se comunica con los microservicios mediante nombres DNS internos de Kubernetes. Por ejemplo:

```text
auth-service:50051
catalog-rating-service:50052
subscription-service:50053
playback-service:50054
notification-service:50055
```

Este diseño evita exponer puertos internos y centraliza la seguridad en el API Gateway.

---

# 11. Manifiestos y Configuraciones de Objetos de Kubernetes

## 11.1 Deployments

Los `Deployments` se utilizan para administrar el ciclo de vida de los Pods de aplicación. Su función principal es mantener el número deseado de réplicas, aplicar actualizaciones progresivas y permitir rollback en caso de errores.

En Quetxal TV, los microservicios principales se definen como `Deployment` para asegurar disponibilidad y reinicio automático ante fallos.

Estructura base:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gateway
  namespace: quetxal-tv-prod
spec:
  replicas: 2
  revisionHistoryLimit: 5
  progressDeadlineSeconds: 300
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: gateway
  template:
    metadata:
      labels:
        app: gateway
    spec:
      containers:
        - name: gateway
          image: ghcr.io/organizacion/quetzal-tv/gateway:latest
          imagePullPolicy: Always
          ports:
            - containerPort: 3000
          resources:
            requests:
              cpu: 100m
              memory: 128Mi
            limits:
              cpu: 250m
              memory: 256Mi
```

La estrategia con `replicas: 2` permite que exista más de una instancia del servicio. Esto reduce el riesgo de indisponibilidad cuando un Pod se reinicia o se actualiza.

## 11.2 Services: ClusterIP vs NodePort vs LoadBalancer

Los `Services` permiten que los Pods se comuniquen usando nombres estables, aunque las IPs internas de los Pods cambien. En esta arquitectura se utiliza principalmente `ClusterIP`.

### ClusterIP

`ClusterIP` expone el servicio únicamente dentro del clúster. Es la opción usada para microservicios internos, bases de datos y Redis.

Ejemplo:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: catalog-rating-service
  namespace: quetxal-tv-prod
spec:
  type: ClusterIP
  selector:
    app: catalog-rating-service
  ports:
    - name: grpc
      port: 50052
      targetPort: 50052
```

Se utiliza `ClusterIP` porque los microservicios no deben ser accedidos directamente desde internet. El único punto de entrada externo es el Ingress.

### NodePort

`NodePort` abre un puerto en cada nodo del clúster. No se utiliza como mecanismo principal porque expone servicios de forma menos controlada y dificulta la administración centralizada del tráfico.

### LoadBalancer

`LoadBalancer` crea un balanceador externo para un Service. No se utiliza por cada microservicio porque aumentaría superficie de exposición, costo y complejidad. En su lugar, se centraliza el acceso externo mediante `Ingress`.

### Ingress

El `Ingress` expone rutas HTTP públicas y dirige tráfico hacia Services internos.

Ejemplo base:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: quetxal-ingress
  namespace: quetxal-tv-prod
spec:
  rules:
    - http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: frontend
                port:
                  number: 80
          - path: /docs
            pathType: Prefix
            backend:
              service:
                name: gateway
                port:
                  number: 3000
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend
                port:
                  number: 80
```

El frontend Nginx recibe `/api` y lo redirige internamente al API Gateway.

## 11.3 ConfigMaps

Los `ConfigMaps` se utilizan para manejar configuración no sensible. En este proyecto se emplean para variables como nombres de host internos, puertos, modo de ejecución y nombres de buckets.

Ejemplo:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: quetxal-config
  namespace: quetxal-tv-prod
data:
  NODE_ENV: "production"
  CORS_ORIGIN: "http://8.232.127.115"
  GCS_MEDIA_BUCKET: "quetxal-tv-media-project-id"
  REDIS_HOST: "redis"
  REDIS_PORT: "6379"
```

Estas variables no contienen contraseñas ni tokens. Su objetivo es desacoplar la configuración del código fuente.

## 8.4 Secrets

Los `Secrets` se utilizan para información sensible, como contraseñas, tokens, claves JWT, credenciales SMTP o strings de conexión con password.

Estructura base sin credenciales explícitas:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: quetxal-secrets
  namespace: quetxal-tv-prod
type: Opaque
stringData:
  JWT_SECRET: "REEMPLAZAR_EN_CLUSTER"
  AUTH_DATABASE_URL: "REEMPLAZAR_EN_CLUSTER"
```

Los Secrets no deben escribirse con valores reales en repositorios públicos. En un ambiente real, se crean mediante comandos seguros o mediante el pipeline de CI/CD usando secretos del proveedor.

Ejemplo de consumo dentro de un Deployment:

```yaml
envFrom:
  - configMapRef:
      name: quetxal-config
  - secretRef:
      name: quetxal-secrets
```

De esta forma, el contenedor recibe las variables en tiempo de ejecución sin que el código tenga credenciales hardcodeadas.

---

# 12. Estrategia Operativa de Despliegue Zero-Downtime

## 12.1 Rollout estándar

Kubernetes administra actualizaciones de Deployments mediante rollouts. Un rollout crea progresivamente nuevos Pods con la versión actualizada de la imagen o configuración y elimina los Pods antiguos cuando los nuevos están listos.

El objetivo es evitar interrupciones mientras se despliegan nuevas versiones de los servicios.

La estrategia utilizada es:

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1
    maxUnavailable: 0
```

## 12.2 Estrategia RollingUpdate

La estrategia `RollingUpdate` actualiza los Pods de forma progresiva. En lugar de apagar todos los Pods y luego iniciar los nuevos, Kubernetes crea Pods nuevos gradualmente y espera que estén listos antes de retirar los antiguos.

Esto es especialmente importante en Quetxal TV porque los usuarios deben seguir navegando el catálogo, consultando planes y consumiendo contenido durante una actualización.

## 12.3 Parámetro maxSurge

`maxSurge` define cuántos Pods adicionales se pueden crear por encima del número deseado de réplicas durante una actualización.

Con:

```yaml
replicas: 2
maxSurge: 1
```

Kubernetes puede tener temporalmente:

```text
2 Pods deseados + 1 Pod adicional = 3 Pods durante el rollout
```

Esto permite iniciar una nueva versión sin apagar inmediatamente la versión anterior.

Ejemplo conceptual:

```text
Estado inicial:
Pod A v1    Ready
Pod B v1    Ready

Durante rollout:
Pod A v1    Ready
Pod B v1    Ready
Pod C v2    Creating/Ready

Cuando Pod C v2 está Ready:
Pod A v1 se elimina
Pod D v2 se crea
```

## 12.4 Parámetro maxUnavailable

`maxUnavailable` define cuántos Pods pueden estar no disponibles durante el proceso de actualización.

Con:

```yaml
maxUnavailable: 0
```

Kubernetes no debe dejar fuera de servicio ningún Pod requerido mientras actualiza. Esto garantiza que siempre exista al menos el número deseado de Pods disponibles antes de retirar instancias antiguas.

Matemáticamente, con `replicas = 2`:

```text
Pods mínimos disponibles = replicas - maxUnavailable
Pods mínimos disponibles = 2 - 0
Pods mínimos disponibles = 2
```

Por lo tanto, durante el despliegue, Kubernetes debe mantener al menos dos Pods disponibles.

## 12.5 Beneficio para contenido multimedia

Esta estrategia reduce interrupciones porque los servicios críticos no son reemplazados todos al mismo tiempo. Mientras un Pod nuevo se inicializa, los Pods antiguos continúan atendiendo tráfico.

Esto es útil para:

* Mantener disponible el catálogo.
* Evitar cortes en consultas de suscripción.
* Mantener operativas rutas de reproducción.
* Evitar fallos visibles durante despliegues del gateway o frontend.
* Permitir rollback si la nueva versión falla.

## 12.6 Rollback automatizado

El rollback permite volver a una versión anterior cuando un despliegue falla. Kubernetes guarda historial de revisiones del Deployment mediante:

```yaml
revisionHistoryLimit: 5
```

Esto permite conservar versiones anteriores para reversión.

El flujo esperado en el pipeline de CD es:

```text
1. Se aplica nueva versión con kubectl apply -k k8s.
2. Kubernetes inicia rollout.
3. El pipeline ejecuta kubectl rollout status.
4. Si los Pods quedan en CrashLoopBackOff o no pasan readinessProbe, el rollout falla.
5. El pipeline ejecuta kubectl rollout undo.
6. Kubernetes restaura la última versión estable.
```

Ejemplo de comando de verificación:

```bash
kubectl rollout status deployment/gateway -n quetxal-tv-prod --timeout=300s
```

Ejemplo de rollback:

```bash
kubectl rollout undo deployment/gateway -n quetxal-tv-prod
```

En un pipeline de GitHub Actions, el flujo puede representarse así:

```yaml
- name: Apply Kubernetes manifests
  run: kubectl apply -k k8s

- name: Verify gateway rollout
  run: kubectl rollout status deployment/gateway -n quetxal-tv-prod --timeout=300s

- name: Rollback gateway on failure
  if: failure()
  run: kubectl rollout undo deployment/gateway -n quetxal-tv-prod
```

Este proceso permite que si una nueva imagen del gateway, frontend o microservicio falla al iniciar, el sistema pueda regresar automáticamente a la versión anterior.

---

# 13. Monitoreo de Salud de la Aplicación

## 13.1 Health Checks en Kubernetes

Kubernetes utiliza sondas para conocer el estado real de los contenedores. Estas sondas permiten reiniciar servicios defectuosos o retirar temporalmente Pods que todavía no están listos para recibir tráfico.

Las dos sondas principales utilizadas son:

* `livenessProbe`
* `readinessProbe`

## 13.2 Liveness Probe

La `livenessProbe` determina si un contenedor sigue vivo. Si esta sonda falla repetidamente, Kubernetes considera que el contenedor está en un estado defectuoso y lo reinicia.

Esto es útil cuando un proceso queda colgado, deja de responder o entra en un estado inválido.

Ejemplo para un servicio HTTP:

```yaml
livenessProbe:
  httpGet:
    path: /docs
    port: 3000
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
```

Interpretación:

* `initialDelaySeconds: 30`: espera 30 segundos antes de empezar a revisar.
* `periodSeconds: 10`: revisa cada 10 segundos.
* `timeoutSeconds: 2`: espera hasta 2 segundos por respuesta.
* `failureThreshold: 3`: si falla 3 veces, reinicia el contenedor.

## 13.3 Readiness Probe

La `readinessProbe` determina si un Pod está listo para recibir tráfico. Si falla, Kubernetes no destruye el Pod inmediatamente, pero lo retira de los endpoints del Service para que no reciba tráfico real.

Ejemplo:

```yaml
readinessProbe:
  httpGet:
    path: /docs
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 10
  timeoutSeconds: 1
  failureThreshold: 3
```

Esta sonda es clave para despliegues zero-downtime porque Kubernetes solo envía tráfico a Pods que ya están listos.

## 13.4 Health Checks del frontend

El frontend se sirve mediante Nginx en el puerto 80. Su health check consulta la raíz `/`.

```yaml
livenessProbe:
  httpGet:
    path: /
    port: 80
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /
    port: 80
  initialDelaySeconds: 10
  periodSeconds: 10
  timeoutSeconds: 1
  failureThreshold: 3
```

Con esto Kubernetes valida que Nginx esté sirviendo la SPA antes de enviar tráfico al frontend.

## 13.5 Health Checks del API Gateway

El API Gateway expone rutas HTTP. Para validar su disponibilidad se utiliza una ruta HTTP como `/docs`.

```yaml
livenessProbe:
  httpGet:
    path: /docs
    port: 3000
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /docs
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 10
  timeoutSeconds: 1
  failureThreshold: 3
```

Esto permite comprobar que la aplicación NestJS inició correctamente y que el servidor HTTP está respondiendo.

## 13.6 Health Checks de microservicios gRPC

Los microservicios internos trabajan principalmente por gRPC. Para ellos se pueden utilizar sondas TCP sobre el puerto del servicio.

Ejemplo:

```yaml
livenessProbe:
  tcpSocket:
    port: 50052
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3

readinessProbe:
  tcpSocket:
    port: 50052
  initialDelaySeconds: 10
  periodSeconds: 10
  timeoutSeconds: 1
  failureThreshold: 3
```

Este tipo de sonda valida que el puerto gRPC esté abierto y que el proceso esté escuchando conexiones.

## 13.7 Diferencia práctica entre Liveness y Readiness

| Sonda           | Pregunta que responde                  | Acción de Kubernetes               |
| --------------- | -------------------------------------- | ---------------------------------- |
| Liveness Probe  | ¿El contenedor sigue vivo?             | Reinicia el contenedor si falla    |
| Readiness Probe | ¿El contenedor puede recibir tráfico?  | Retira el Pod del Service si falla |
| Startup Probe   | ¿La aplicación ya terminó de arrancar? | Protege apps con arranque lento    |

En Quetxal TV, las sondas `livenessProbe` y `readinessProbe` permiten que Kubernetes detecte errores automáticamente y evite enviar tráfico a Pods que aún no están listos.

## 13.8 Impacto operativo

La configuración de health checks mejora la operación del sistema porque:

* Reduce fallos visibles para el usuario.
* Permite reinicio automático de Pods colgados.
* Evita que el Ingress enrute tráfico hacia Pods no listos.
* Hace más seguro el RollingUpdate.
* Permite que el rollback automático tenga una señal clara para detectar fallos.
* Mejora la confiabilidad del consumo de contenido multimedia y consultas del catálogo.

En conjunto, los Deployments, Services, ConfigMaps, Secrets, RollingUpdate, rollback y health checks forman una estrategia de despliegue robusta para operar Quetxal TV en Kubernetes.
