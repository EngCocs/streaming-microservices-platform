# Diagrama de despliegue

```mermaid
flowchart TB
  subgraph CICD["GitHub Actions"]
    PR["PR: CI tests/build"]
    DEV["develop: build images + deploy VM APP"]
    TAG["tag v*: build images + deploy GKE"]
  end

  subgraph GCP["GCP project-4b24b3bf-1e2c-41b8-b73"]
    subgraph K8S["GKE quetxal-tv-release"]
      ING["Ingress quetxal-ingress"]
      FEK["frontend"]
      GWK["gateway"]
      WPK["gateway-watch-party"]
      MSK["auth/catalog/subscription/playback/notification"]
    end

    subgraph VMAPP["quetxal-tv-app-vm"]
      RP["nginx reverse-proxy"]
      FED["frontend container"]
      GWD["gateway container"]
      WPD["gateway-watch-party container"]
      MSD["microservice containers"]
      REDIS["redis container"]
    end

    VMDB["instance-20260609-081520\nPostgreSQL Docker\n10.128.0.3"]
    GCS["GCS media bucket"]
    OBS["ELK + Prometheus/Grafana"]
  end

  TAG --> ING
  DEV --> RP
  ING --> FEK
  ING --> GWK
  ING --> WPK
  GWK --> MSK
  WPK --> MSK
  MSK --> VMDB
  GWD --> MSD
  WPD --> MSD
  MSD --> VMDB
  GWK --> GCS
  GWD --> GCS
  K8S --> OBS
  VMAPP --> OBS
  VMDB --> OBS
```
