# Arquitectura alto nivel

```mermaid
flowchart LR
  GH["GitHub Actions"] --> TF["Terraform"]
  GH --> AN["Ansible"]
  GH --> GKE["GKE quetxal-tv-release"]
  GH --> VMAPP["VM APP Docker Compose"]

  TF --> GKE
  TF --> VMAPP
  TF --> VMDB["VM BD PostgreSQL"]
  AN --> VMAPP
  AN --> VMDB

  USER["Usuarios"] --> ING["GKE Ingress HTTPS nip.io"]
  ING --> GKE
  USER --> PROXY["VM APP reverse proxy 80/443"]
  PROXY --> VMAPP

  GKE --> VMDB
  VMAPP --> VMDB
  GKE --> GCS["GCS media bucket"]
  VMAPP --> GCS
  VMDB --> BK["GCS backups bucket"]

  GKE --> ELK["ELK"]
  VMAPP --> ELK
  VMDB --> ELK
  GKE --> PROM["Prometheus/Grafana"]
  VMAPP --> PROM
  VMDB --> PROM
```

## Componentes

- GKE: ejecuta microservicios y frontend en Kubernetes, sin bases activas.
- VM BD: ejecuta PostgreSQL externo y conserva las bases reales.
- VM APP: ejecuta el proyecto completo con Docker Compose y usa la VM BD por IP privada.
- GCS: media y backups.
- CI/CD: `develop` despliega VM APP; tags `v*` despliegan GKE.
