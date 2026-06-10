# Decisiones Arquitectonicas

Este documento describe las decisiones de estructura y herramientas tomadas durante el
desarrollo del proyecto. Se registran unicamente decisiones reales, derivadas del codigo
y la configuracion del repositorio.

---

## 1. Patron arquitectonico: Microservicios

**Decision:** el sistema se divide en servicios independientes, cada uno con
responsabilidad unica, base de datos propia y ciclo de despliegue propio.

**Servicios:**

| Servicio                  | Responsabilidad                                      |
|---------------------------|------------------------------------------------------|
| `auth_service`            | Autenticacion, sesiones y gestion de perfiles        |
| `catalog_rating_service`  | Catalogo de contenido y calificaciones/resenias      |
| `subscription-fx-service` | Suscripciones y tipos de cambio de divisa            |
| `playback_service`        | Reproduccion e historial de reproducciones           |
| `notification_service`    | Envio de correos y notificaciones al usuario         |
| `gateway`                 | Punto de entrada unico; enruta al servicio correcto  |
| `frontend`                | Interfaz web del usuario                             |

**Por que:** permite que cada equipo trabaje y despliegue su modulo de forma
independiente, y que los servicios escalen por separado segun su carga.

---

## 2. Comunicacion entre servicios: gRPC

**Decision:** todos los microservicios se comunican entre si usando gRPC con archivos
`.proto` que definen los contratos.

**Por que:** gRPC ofrece contratos tipados, serialization binaria eficiente y soporte
nativo de streaming, lo que facilita la interoperabilidad entre servicios escritos en
distintos lenguajes (TypeScript, Python, Go).

---

## 3. API Gateway como unico punto de entrada HTTP

**Decision:** el `gateway` (NestJS) es el unico servicio que expone HTTP hacia el
exterior (puerto 3000). El frontend y cualquier cliente externo solo se comunican con el
gateway; nunca directamente con los microservicios.

**Por que:** centraliza autenticacion, CORS, validacion de headers y documentacion
Swagger en un solo lugar, sin duplicar esa logica en cada servicio.

---

## 4. Lenguajes y frameworks por servicio

Cada servicio usa el lenguaje que mejor se ajusta a su naturaleza:

| Servicio                  | Lenguaje   | Framework / Herramientas principales              |
|---------------------------|------------|---------------------------------------------------|
| `gateway`                 | TypeScript | NestJS 11, Swagger, Helmet, CORS, cookie-parser   |
| `auth_service`            | TypeScript | NestJS 11, TypeORM, Passport-JWT, bcrypt          |
| `catalog_rating_service`  | Python     | gRPC (grpcio), psycopg2, patron repositorio       |
| `subscription-fx-service` | Go         | net/grpc, lib/pq, go-redis                        |
| `playback_service`        | TypeScript | NestJS 11, gRPC client                            |
| `notification_service`    | TypeScript | NestJS 11, Nodemailer, gRPC client                |
| `frontend`                | TypeScript | React 19, Vite, React Router                      |

**Por que:** el equipo ya conocia estas tecnologias; no se introdujo ninguna herramienta
nueva solo por tendencia.

---

## 5. Base de datos: PostgreSQL por servicio

**Decision:** cada microservicio tiene su propia instancia de PostgreSQL 15 (Alpine).
Las bases de datos no se comparten entre servicios.

| Servicio                  | Base de datos       |
|---------------------------|---------------------|
| `auth_service`            | `postgres` (db_server) |
| `catalog_rating_service`  | `postgres` (db_server) |
| `subscription-fx-service` | `subscription_fx_db`   |
| `playback_service`        | `playback_db`          |
| `notification_service`    | `notification_db`      |

**Por que:** el aislamiento de datos refuerza la independencia de cada servicio y evita
que una migracion en un modulo afecte a los demas.

---

## 6. Cache: Redis

**Decision:** el `subscription-fx-service` usa Redis 7 (Alpine) para cachear los tipos
de cambio de divisa.

**Por que:** los tipos de cambio se consultan frecuentemente y cambian con poca
frecuencia; guardarlos en cache reduce las consultas a la base de datos y mejora el
tiempo de respuesta.

---

## 7. Contenedorizacion y orquestacion local: Docker y Docker Compose

**Decision:** todos los servicios, bases de datos y Redis se levantan con
`docker-compose.local.yml`. Cada servicio tiene su propio `Dockerfile`.

**Por que:** garantiza que todos los integrantes del equipo tengan el mismo ambiente de
desarrollo sin configuraciones manuales de dependencias.

**Red compartida:** todos los contenedores pertenecen a la red `quetzal_network`
(bridge), lo que permite que se resuelvan por nombre de contenedor dentro del compose.

---

## 8. Diagrama de herramientas

```
[Frontend - React/Vite]
        |  HTTP
        v
[Gateway - NestJS]  <-- Swagger, Helmet, CORS
        |  gRPC
        +---> [auth_service      - NestJS + TypeORM + JWT]  --> PostgreSQL
        +---> [catalog_rating    - Python + grpcio]          --> PostgreSQL
        +---> [subscription-fx   - Go + grpc + go-redis]     --> PostgreSQL + Redis
        +---> [playback_service  - NestJS + gRPC]            --> PostgreSQL
        +---> [notification_svc  - NestJS + Nodemailer]      --> PostgreSQL
```

---

## 9. Control de versiones y colaboracion

**Decision:** repositorio Git con ramas por microservicio/feature (`feature/auth-service`,
`feature/Catalog_Service`, `feature/subscription_service`, `feature/play_noti_service`).

**Por que:** permite que cada integrante trabaje en su modulo sin pisar el trabajo de
los demas, y facilita la integracion gradual al `main`.
