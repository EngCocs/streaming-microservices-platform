# Persona 3 - Infraestructura Fase 3

## Que es

Documento base para la responsabilidad DevOps de Persona 3 en Quetxal TV: GCP, GKE, Compute Engine, Terraform, Ansible, CI/CD, smoke tests, monitoreo y pruebas de carga.

## Como funciona en este proyecto

- `develop` puede ejecutarse en VM con Docker Compose.
- `release` debe ejecutarse en GKE.
- La fase 3 objetivo exige base de datos externa en Compute Engine, no PostgreSQL dentro de Pods.
- El trafico externo debe centralizarse por Ingress.
- GCS se usa para multimedia desde el gateway con Application Default Credentials / Workload Identity.

## Archivos involucrados

- `infra/terraform/`
- `infra/ansible/`
- `k8s/`
- `k8s/external-db/`
- `.github/workflows/release.yml`
- `scripts/smoke-tests.sh`
- `scripts/smoke-tests.ps1`

## Comandos de validacion

```bash
docker compose config --quiet
docker compose --env-file .env.gcp.example -f docker-compose.cloud.yml config --quiet
kubectl apply --dry-run=client -k k8s
```

## Comandos que NO deben ejecutarse sin autorizacion

```bash
terraform apply
terraform destroy
kubectl apply -k k8s
gcloud delete
gcloud compute instances delete
gcloud container clusters delete
```

## Capturas pendientes

- GKE workloads.
- Ingress publico.
- Buckets GCS.
- VM externa de DB.
- Pipeline release exitoso.
- Smoke tests.
- Dashboards Prometheus/Grafana.
- ELK/Kibana.
- Reporte HTML Locust.

## Riesgos

- DBs aun existen como Pods en Kubernetes.
- Secrets y passwords siguen hardcodeados en partes heredadas.
- Falta monitoreo y pruebas de carga.
- Terraform/Ansible aun no han sido aplicados en GCP.
