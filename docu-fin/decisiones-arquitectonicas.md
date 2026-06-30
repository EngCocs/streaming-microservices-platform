# Decisiones Arquitectónicas

Este documento describe las decisiones de estructura y herramientas tomadas durante el desarrollo del proyecto. Se registran únicamente decisiones reales, derivadas del código y la configuración del repositorio.

---

## 1. Patrón arquitectónico: Microservicios

**Decisión:** el sistema se divide en servicios independientes, cada uno con responsabilidad única, base de datos propia y ciclo de despliegue propio.

**Servicios:**

| Servicio | Responsabilidad |
| --- | --- |
| `auth_service` | Autenticación, sesiones y gestión de perfiles |
| `catalog_rating_service` | Catálogo de contenido y calificaciones/reseñas |
| `subscription-fx-service` | Suscripciones y tipos de cambio de divisa |
| `playback_service` | Reproducción e historial de reproducciones |
| `notification_service` | Envío de correos y notificaciones al usuario |
| `gateway` | Punto de entrada único; enruta al servicio correcto |
| `frontend` | Interfaz web del usuario |

**Por qué:** permite que cada equipo trabaje y despliegue su módulo de forma independiente, y que los servicios escalen por separado según su carga.

---

## 2. Comunicación entre servicios: gRPC

**Decisión:** todos los microservicios se comunican entre sí usando gRPC con archivos `.proto` que definen los contratos.

**Por qué:** gRPC ofrece contratos tipados, serialización binaria eficiente y soporte nativo de streaming, lo que facilita la interoperabilidad entre servicios escritos en distintos lenguajes (TypeScript, Python, Go).

---

## 3. API Gateway como único punto de entrada HTTP

**Decisión:** el `gateway` (NestJS) es el único servicio que expone HTTP hacia el exterior (puerto 3000). El frontend y cualquier cliente externo solo se comunican con el gateway; nunca directamente con los microservicios.

**Por qué:** centraliza autenticación, CORS, validación de headers y documentación Swagger en un solo lugar, sin duplicar esa lógica en cada servicio.

---

## 4. Lenguajes de programación y Frameworks utilizados

**¿Qué?** Se seleccionaron múltiples lenguajes (TypeScript, Python, Go) y frameworks específicos (NestJS, React/Vite, gRPC).

**¿Por qué?** Porque el equipo ya conocía estas tecnologías y se aprovechó la principal ventaja de los microservicios: la políglota. No se introdujo ninguna herramienta nueva solo por tendencia, priorizando la eficiencia del desarrollador.

**¿Para qué?** Para resolver problemas específicos con la herramienta más adecuada. Go para alta concurrencia en transacciones, Python para el manejo de datos y catálogos, y TypeScript para un ecosistema unificado entre Backend (NestJS) y Frontend (React).

### Mapeo de Aplicaciones de lenguajes y frameworks por cada microservicio

| Servicio | Lenguaje | Framework / Herramientas principales |
| --- | --- | --- |
| `gateway` | TypeScript | NestJS 11, Swagger, Helmet, CORS, cookie-parser |
| `auth_service` | TypeScript | NestJS 11, TypeORM, Passport-JWT, bcrypt |
| `catalog_rating_service` | Python | gRPC (grpcio), psycopg2, patrón repositorio |
| `subscription-fx-service` | Go | net/grpc, lib/pq, go-redis |
| `playback_service` | TypeScript | NestJS 11, gRPC client |
| `notification_service` | TypeScript | NestJS 11, Nodemailer, gRPC client |
| `frontend` | TypeScript | React 19, Vite, React Router |

---

## 5. Ecosistema de base de datos

**¿Qué?** Se utiliza PostgreSQL 15 como motor de base de datos relacional y Redis 7 como almacenamiento en memoria (caché). Cada microservicio posee su propia instancia o base de datos lógica aislada.

| Servicio | Base de datos |
| --- | --- |
| `auth_service` | `postgres` (db_server) |
| `catalog_rating_service` | `postgres` (db_server) |
| `subscription-fx-service` | `subscription_fx_db` |
| `playback_service` | `playback_db` |
| `notification_service` | `notification_db` |

**¿Por qué?** PostgreSQL ofrece cumplimiento transaccional ACID robusto y esquemas relacionales estrictos. Redis ofrece latencia ultrabaja. El aislamiento de datos refuerza la independencia de cada servicio y evita que una migración en un módulo afecte a los demás.

**¿Para qué?** PostgreSQL se usa para la persistencia a largo plazo de entidades de negocio (usuarios, catálogo, historial, suscripciones). Redis se utiliza específicamente en el `subscription-fx-service` para cachear los tipos de cambio de divisas, reduciendo las consultas a disco y mejorando los tiempos de respuesta.

---

## 6. Herramienta de automatización para el pipeline CI/CD

**¿Qué?** Se utiliza GitHub Actions mediante flujos de trabajo (workflows) definidos en YAML.

**¿Por qué?** Al tener el código alojado en GitHub, GitHub Actions provee integración nativa sin necesidad de mantener servidores externos (como Jenkins). Permite la inyección segura de secretos (GHCR_TOKEN, llaves SSH).

**¿Para qué?** Para automatizar la construcción de las imágenes Docker, subirlas al GitHub Container Registry (GHCR) o Artifact Registry, y ejecutar el despliegue automatizado hacia las máquinas virtuales (rama develop) o hacia el clúster de Kubernetes (rama release).

---

## 7. Servicios de nubes utilizados

**¿Qué?** Se seleccionó Google Cloud Platform (GCP) utilizando múltiples de sus servicios: Google Compute Engine (GCE), Google Kubernetes Engine (GKE), Google Cloud Storage (GCS) y Artifact Registry.

**¿Por qué?** GCP ofrece un ecosistema altamente integrado para contenedores y almacenamiento, con herramientas de línea de comandos robustas y compatibilidad nativa con flujos modernos de DevOps.

**¿Para qué?** - **GCE (Compute Engine):** Para hospedar el entorno de integración en la rama `develop` utilizando Docker Compose.

* **GKE (Kubernetes Engine):** Para la orquestación, balanceo de carga (Ingress) y alta disponibilidad en la rama `release` / producción.
* **GCS (Cloud Storage):** Para almacenar de manera persistente los archivos multimedia pesados (portadas de películas, videos) y los backups de la base de datos, descargando a los microservicios de esta responsabilidad.
* **Artifact Registry:** Como registro privado para almacenar las imágenes de contenedores listas para producción.

---

## 8. Mecanismos de seguridad para autenticación y autorización

**¿Qué?** Se implementó un esquema basado en JSON Web Tokens (JWT) y el cifrado de contraseñas mediante `bcrypt` en el microservicio de Auth, coordinado a través de validación en el API Gateway.

**¿Por qué?** JWT es un mecanismo "stateless" (sin estado), lo que significa que el servidor no necesita guardar las sesiones en la base de datos o en memoria. Esto es ideal para arquitecturas de microservicios. `Bcrypt` se usa porque agrega una capa matemática de "salting" que hace inviable descifrar contraseñas robadas.

**¿Para qué?** - **Autenticación:** Para verificar la identidad de los usuarios que ingresan al sistema cotejando credenciales cifradas.

* **Autorización:** Para proteger endpoints. El API Gateway intercepta las peticiones, lee el JWT y permite o deniega el acceso a las funciones de administración o catálogos dependiendo de los roles embebidos en el token.

---

## 9. Contenedorización y orquestación local

**Decisión:** todos los servicios, bases de datos y Redis se levantan con `docker-compose.local.yml`. Cada servicio tiene su propio `Dockerfile`.

**Por qué:** garantiza que todos los integrantes del equipo tengan el mismo ambiente de desarrollo sin configuraciones manuales de dependencias.

**Red compartida:** todos los contenedores pertenecen a la red `quetzal_network` (bridge), lo que permite que se resuelvan por nombre de contenedor dentro del compose.

---

## 10. Diagrama de herramientas

```
[Frontend - React/Vite]
        |  HTTP
        v
[Gateway - NestJS]  <-- Swagger, Helmet, CORS, JWT Auth
        |  gRPC
        +---> [auth_service      - NestJS + TypeORM]      --> PostgreSQL
        +---> [catalog_rating    - Python + grpcio]       --> PostgreSQL + GCS
        +---> [subscription-fx   - Go + grpc + go-redis]  --> PostgreSQL + Redis
        +---> [playback_service  - NestJS + gRPC]         --> PostgreSQL
        +---> [notification_svc  - NestJS + Nodemailer]   --> PostgreSQL

```

---

## 11. Control de versiones y colaboración

**Decisión:** repositorio Git con ramas por microservicio/feature (`feature/auth-service`, `feature/Catalog_Service`, `feature/subscription_service`, `feature/play_noti_service`).

**Por qué:** permite que cada integrante trabaje en su módulo sin pisar el trabajo de los demás, y facilita la integración gradual a `develop` y `main` para detonar los pipelines de CI/CD correspondientes.