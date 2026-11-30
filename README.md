# Quetxal TV — Plataforma de Streaming con Microservicios Políglotas

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Go](https://img.shields.io/badge/Go-00ADD8?style=flat-square&logo=go&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![gRPC](https://img.shields.io/badge/gRPC-244C5A?style=flat-square&logo=google&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Kubernetes](https://img.shields.io/badge/Kubernetes_GKE-326CE5?style=flat-square&logo=kubernetes&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-7B42BC?style=flat-square&logo=terraform&logoColor=white)
![Ansible](https://img.shields.io/badge/Ansible-EE0000?style=flat-square&logo=ansible&logoColor=white)
![GCP](https://img.shields.io/badge/Google_Cloud-4285F4?style=flat-square&logo=googlecloud&logoColor=white)

## Resumen ejecutivo

Plataforma OTT de streaming de video construida con un API Gateway, frontend SPA y 5 microservicios políglotas comunicados mediante gRPC (autenticación y perfiles con control parental, catálogo con calificaciones y recomendaciones, suscripciones multimoneda/FX, reproducción con *Watch Parties* en tiempo real y notificaciones). Incluye aprovisionamiento con Terraform y Ansible, despliegue en Google Kubernetes Engine (GKE) y VM Docker Compose, pipelines de CI/CD, pruebas de carga y observabilidad centralizada.

## Arquitectura del sistema

```mermaid
flowchart LR
    Client["Frontend SPA (React + Vite)"] -->|"HTTP/REST & WebSockets"| GW["API Gateway (NestJS + Swagger + WS)"]

    GW -->|"gRPC :50051"| Auth["Auth & Profiles (NestJS)"]
    GW -->|"gRPC :50052"| Catalog["Catalog & Ratings (Python)"]
    GW -->|"gRPC :50053"| Sub["Subscriptions & FX (Go)"]
    GW -->|"gRPC :50054"| Play["Playback Service (NestJS)"]
    GW -->|"gRPC :50055"| Notif["Notifications Service (NestJS)"]

    Auth --> PG["PostgreSQL (Multi-DB)"]
    Catalog --> PG
    Sub --> PG
    Play --> PG
    Notif --> PG
    GW --> PG

    Sub --> Redis["Redis Cache"]
    Play --> GCS["Google Cloud Storage"]
    Catalog --> GCS
    GW --> GCS

    subgraph Infra["Infraestructura, CI/CD y Observabilidad (GCP)"]
        direction TB
        TF["Terraform + Ansible"] --> GKE["GKE Ingress HTTPS / VM App"]
        GHA["GitHub Actions CI/CD"] --> GKE
        GKE --> Obs["ELK Stack + Prometheus"]
    end
```

## Stack tecnológico

| Categoría | Tecnologías |
| :--- | :--- |
| **Backend & Comunicación** | TypeScript, NestJS (Gateway, Auth, Playback, Notifications), Python (`grpcio`, Catalog/Ratings), Go (`google.golang.org/grpc`, Subscriptions/FX), gRPC / Protocol Buffers, WebSockets (`ws`), Swagger/OpenAPI, Jest |
| **Frontend** | React 19, TypeScript, Vite, React Router |
| **Datos & Almacenamiento** | PostgreSQL (`TypeORM`, `pg`, `psycopg2`, `lib/pq`), Redis (`go-redis`), Google Cloud Storage (`@google-cloud/storage`) |
| **Cloud, DevOps & Observabilidad** | Docker, Docker Compose, Kubernetes (GKE, Kustomize, Ingress, cert-manager / Let's Encrypt), Terraform, Ansible, GitHub Actions, ELK Stack (Elasticsearch, Logstash, Kibana, Filebeat), Prometheus, Locust |

## Mi rol y contribuciones

* Diseño e implementación end-to-end del microservicio `subscription-fx-service` en Go, gRPC, PostgreSQL y Redis (contratos `.proto`, gestión de planes/suscripciones y conversión multimoneda FX).
* Desarrollo del módulo *Watch Party* en tiempo real sobre WebSockets entre el API Gateway y el frontend React (sincronización de video, chat, panel de participantes conectados, descarga de video y notificaciones al publicar contenido).
* Implementación del módulo de auditoría con exportación de reportes PDF en el Gateway, estabilización de pruebas unitarias para CI/CD y elaboración de documentación de arquitectura (vistas 4+1, diagramas ER y de secuencia).

## Documentación técnica detallada

* **Arquitectura, diseño y despliegue:**
  * [Arquitectura de alto nivel](./docs/fase3/arquitectura-alto-nivel.md) · [Diagrama de despliegue](./docs/fase3/diagrama-despliegue.md) · [Resumen de despliegue final](./docs/fase3/resumen-despliegue-final.md)
  * [Decisiones arquitectónicas](./docu-fin/decisiones-arquitectonicas.md) · [Principios SOLID](./docu-fin/SOLID.md) · [Algoritmo de recomendaciones](./docu-fin/algoritmo.md)
  * [Despliegue en GCP](./README_GCP.md) · [CI/CD (VM y Kubernetes)](./docs/fase3/cicd-vm-k8s.md) · [Base de datos externa](./docs/fase3/db-externa.md) · [K8s DB externa](./k8s/external-db/README.md)
* **Microservicios y módulos:**
  * [API Gateway](./gateway/README.md) · [Frontend Web](./frontend/README.md)
  * [Auth & Profiles Service](./auth_service/README.md) · [Catalog & Ratings Service](./catalog_rating_service/README.md)
  * [Subscriptions & FX — Requerimientos](./subscription-fx-service/Documentacion/S1_Requerimientos_Subscription_FX.md) · [Casos de uso](./subscription-fx-service/Documentacion/S2_CasosUso_Subscription_FX.md)
  * [Playback Service](./playback_notification_service/service_playback/backend/README.md) · [Notifications Service](./playback_notification_service/service_notification/backend/README.md)
* **Infraestructura, observabilidad y pruebas de carga:**
  * [Terraform](./infra/terraform/README.md) ([Manual](./docu-fin/Terraform/MANUAL_TERRAFORM.md)) · [Ansible](./infra/ansible/README.md) ([Manual](./docu-fin/Ansible/MANUAL_ANSIBLE.md))
  * [ELK Stack](./observability/elk/README.md) ([Manual](./docu-fin/Stack%20ELK/MANUAL_ELK.md)) · [Prometheus](./observability/prometheus/README.md) · [Grafana](./observability/grafana/README.md) ([Manual](./docu-fin/Prometeus-Grafana/MANUAL_PROMETHEUS_GRAFANA.md))
  * [Pruebas de carga con Locust](./load-tests/README.md) ([Manual](./docu-fin/Locust/MANUAL_LOCUST.md))

## Guía rápida de instalación y ejecución local

### Prerrequisitos

* Docker Desktop (o Docker Engine + Compose v2)
* Puertos locales disponibles: `3000` (Gateway), `5173` (Frontend), `5432` / `5433` (PostgreSQL), `6379` (Redis) y `50051`–`50055` (servicios gRPC).

### Pasos de ejecución

1. *(Opcional para overrides o despliegue cloud)* Copia la plantilla de variables de entorno:

   ```bash
   cp .env.example .env
   ```

2. Levanta toda la pila de contenedores desde la raíz del repositorio:

   ```bash
   docker compose up -d --build
   docker compose ps -a
   ```

   > **Nota:** El trabajo inicial `shared_db_setup` aplica automáticamente las migraciones y datos semilla en PostgreSQL y finaliza con estado `Exited (0)`.

3. Verifica los endpoints principales:
   * **Frontend Web:** `http://localhost:5173`
   * **Swagger API Docs:** `http://localhost:3000/docs`
   * **Catálogo (REST):** `http://localhost:3000/catalog`
