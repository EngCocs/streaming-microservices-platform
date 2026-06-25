# Checklist Persona 3 - Fase 3

## Listo

- [x] Estructura Terraform base creada.
- [x] Estructura Ansible base creada.
- [x] Documentacion base de infraestructura creada.
- [x] Smoke tests Linux/PowerShell creados.
- [x] Plantillas Prometheus/Grafana creadas.
- [x] Plantillas ELK creadas.
- [x] Locust base creado.
- [x] Documentacion de capturas creada.
- [x] Documentacion `k8s/external-db` creada para futura DB externa.
- [x] Manifests Kubernetes renderizan con `kubectl apply --dry-run=client -k k8s`.

## Pendiente

- [ ] Instalar Terraform localmente.
- [ ] Ejecutar `terraform fmt -recursive`.
- [ ] Ejecutar `terraform validate`.
- [ ] Definir backend remoto de Terraform state.
- [ ] Instalar Ansible localmente.
- [ ] Ejecutar syntax-check de playbooks.
- [ ] Convertir DB interna de Kubernetes a DB externa en Compute Engine.
- [ ] Definir ConfigMaps/Secrets reales para hosts de DB externa.
- [ ] Crear Secrets reales fuera del repo.
- [ ] Confirmar que Ingress sea el unico punto externo en release.
- [ ] Ejecutar smoke tests contra entorno autorizado.
- [ ] Ejecutar Locust y guardar reporte HTML.

## Requiere GCP encendido

- [ ] Ejecutar `terraform plan`.
- [ ] Validar red, subredes y firewall.
- [ ] Validar buckets GCS.
- [ ] Validar service accounts.
- [ ] Validar Terraform contra proyecto real sin aplicar cambios no autorizados.

## Requiere VM encendida

- [ ] Ejecutar Ansible contra VM de DB.
- [ ] Instalar PostgreSQL.
- [ ] Crear usuarios y bases.
- [ ] Validar acceso privado PostgreSQL.
- [ ] Validar node-exporter.

## Requiere GKE con nodos

- [ ] Instalar Prometheus/Grafana con Helm.
- [ ] Instalar ELK o alternativa.
- [ ] Aplicar ServiceMonitors.
- [ ] Validar Ingress publico.
- [ ] Validar CI/CD release con imagen versionada.
- [ ] Ejecutar smoke tests contra Ingress.
- [ ] Ejecutar Locust contra IP/dominio autorizado.

## Requiere capturas

- [ ] Terraform plan.
- [ ] Ansible playbook aplicado.
- [ ] GKE workloads.
- [ ] Ingress.
- [ ] Workloads/deployments.
- [ ] VM DB.
- [ ] Buckets GCS.
- [ ] GitHub Actions release.
- [ ] Prometheus targets.
- [ ] Grafana dashboards.
- [ ] Kibana Discover.
- [ ] Locust HTML.
- [ ] Smoke tests exitosos.

## Requiere integracion con Persona 1

- [ ] Confirmar endpoints estables de playback.
- [ ] Confirmar logs transaccionales esperados.
- [ ] Confirmar si playback expone metricas.

## Requiere integracion con Persona 2

- [ ] Confirmar rutas finales del frontend para smoke tests visuales.
- [ ] Confirmar flujos protegidos que pueden entrar en Locust con token.
- [ ] Confirmar que perfil/control parental no requiere cambios de infraestructura adicionales.
