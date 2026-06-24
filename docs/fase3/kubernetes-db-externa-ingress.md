# Kubernetes, DB Externa e Ingress

## Que es

Documento de transicion desde DBs internas en Pods hacia PostgreSQL externo en Compute Engine.

## Como funciona en este proyecto

Estado actual:

- `k8s/02-databases.yaml` define PostgreSQL dentro del cluster.
- `k8s/01-pvc.yaml` define PVCs para esas DBs.
- `k8s/02b-db-setup-job.yaml` aplica migraciones y seeds.
- `k8s/05-ingress.yaml` expone HTTP con Ingress GCE.

Estado objetivo:

- DBs en Compute Engine.
- GKE consume hosts privados por ConfigMap/Secret.
- No exponer DBs, Redis ni gRPC publicamente.
- Ingress sigue siendo el punto de entrada externo.

## Archivos involucrados

- `k8s/01-pvc.yaml`
- `k8s/02-databases.yaml`
- `k8s/02b-db-setup-job.yaml`
- `k8s/03-microservices.yaml`
- `k8s/04-frontend-gateway.yaml`
- `k8s/05-ingress.yaml`
- `k8s/external-db/*`

## Comandos de validacion

```bash
kubectl apply --dry-run=client -k k8s
kubectl kustomize k8s
```

## Comandos que NO deben ejecutarse sin autorizacion

```bash
kubectl apply -k k8s
kubectl delete pvc --all -n quetxal-tv-prod
kubectl delete namespace quetxal-tv-prod
```

## Capturas pendientes

- Ingress con IP publica.
- Services internos ClusterIP.
- Workloads GKE.
- Configuracion de DB externa.

## Riesgos

- Las DBs internas siguen siendo legacy y no cumplen fase 3.
- Cambiar `maxSurge: 0` y `maxUnavailable: 1` reduce Pending por CPU, pero permite una replica menos durante rollout.
- Los Secrets reales deben crearse fuera del repo.
