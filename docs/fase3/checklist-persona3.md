# Checklist Persona 3 - Fase 3

## Infraestructura

- [ ] Terraform validado con `terraform validate`.
- [ ] Backend remoto de state definido.
- [ ] VPC/subnet/firewall creados.
- [ ] GKE creado o importado.
- [ ] VM externa de PostgreSQL creada.
- [ ] Buckets GCS media/backups creados.
- [ ] Service accounts y Workload Identity configurados.

## Configuracion de VMs

- [ ] Ansible syntax-check OK.
- [ ] PostgreSQL instalado en VM externa.
- [ ] DBs y usuarios creados.
- [ ] Acceso PostgreSQL limitado a rangos privados.
- [ ] node-exporter activo.

## Kubernetes

- [ ] Manifests renderizan con `kubectl apply --dry-run=client -k k8s`.
- [ ] DBs internas retiradas del overlay release o marcadas legacy.
- [ ] Deployments apuntan a DB externa.
- [ ] Ingress es unico punto externo.
- [ ] Secrets reales creados fuera del repo.

## CI/CD

- [ ] Release workflow usa OIDC.
- [ ] Imagenes versionadas por release.
- [ ] Kubernetes pinneado a version, no `latest`.
- [ ] Smoke tests ejecutados.
- [ ] Rollback automatico validado.

## Observabilidad y carga

- [ ] Prometheus desplegado.
- [ ] Grafana desplegado.
- [ ] ELK o alternativa desplegada.
- [ ] Locust creado.
- [ ] Reporte HTML de Locust generado.

## Evidencia

- [ ] Captura GKE workloads.
- [ ] Captura Ingress.
- [ ] Captura VM DB.
- [ ] Captura buckets GCS.
- [ ] Captura GitHub Actions release.
- [ ] Captura dashboards.
- [ ] Captura Locust.
