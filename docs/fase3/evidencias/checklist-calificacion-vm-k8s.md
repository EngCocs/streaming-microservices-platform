# Checklist tecnico VM + GKE

Fecha: 2026-06-29

## 1. Kubernetes

- [x] Ingress existe: `quetxal-ingress` en `quetxal-tv-prod`.
- [x] La app se expone por Ingress, no por NodePort ni LoadBalancer.
- [x] Los deployments de app tienen `livenessProbe` y `readinessProbe`.
- [x] Existen ConfigMaps y Secrets para configuracion runtime.
- [x] `k8s/kustomization.yaml` ya no incluye PVCs, deployments de DB ni job de setup de DB.
- [x] Los microservicios corren en GKE: frontend, gateway, auth, catalog, subscription, playback, notification.
- [x] ELK, Prometheus y Grafana estan instalados en nube segun evidencias previas.
- [ ] Validar en cada release que `kubectl get deploy db-server subscription-db playback-db notification-db` quede `0/0` o ausente.

## 2. VM BD

- [x] PostgreSQL externo corre en Compute Engine.
- [x] IP privada documentada: `10.128.0.3`.
- [x] Bases reales fuera del cluster: `db_auth`, `db_catalog`, `subscription_fx_db`, `playback_db`, `notification_db`.
- [x] GKE y VM APP deben conectarse a `10.128.0.3:5432`.
- [x] La VM BD no debe ejecutar el stack completo de la app.

## 3. VM APP

- [x] Terraform agrega VM propuesta `quetxal-tv-app-vm`.
- [x] Ansible instala Docker y valida Docker Compose plugin.
- [x] `docker-compose.cloud.yml` despliega la app completa sin bases transaccionales.
- [x] Todos los servicios usan `DB_HOST=10.128.0.3` desde `.env` runtime.
- [x] No hay Postgres/MySQL/MongoDB en `docker-compose.cloud.yml`.
- [x] Reverse proxy publica HTTP 80 y deja 443 reservado para TLS.
- [ ] Crear VM con `terraform apply` solo con autorizacion.
- [ ] Ejecutar `docker ps` en VM APP despues del deploy real.

## 4. CI/CD

- [x] `develop` despliega a VM APP con tag `develop-<sha>`.
- [x] `v*` despliega a GKE con tag inmutable de release.
- [x] Workflows cortan ante fallos de tests/build/deploy.
- [x] CI ejecuta tests/cobertura/build checks antes de deploy.
- [x] Smoke tests se ejecutan despues de deploy VM y GKE.
- [x] Job de Locust HTML preparado en workflow de tag GKE.
- [x] No se usan tags Docker `latest`.

## 5. Observabilidad

- [x] ELK/Prometheus/Grafana existentes documentados para cluster.
- [x] Ansible prepara `node_exporter` para VM APP y VM BD.
- [x] Ansible deja Filebeat preparado y deshabilitado por defecto hasta aprobar Logstash.
- [x] Ansible deja `postgres_exporter` preparado para VM BD de forma opt-in.
- [ ] Agregar targets reales de VM APP/BD a Prometheus cuando existan IPs finales.
- [ ] Activar Filebeat con endpoint privado de Logstash aprobado.
