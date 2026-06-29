# Plan observabilidad VM APP y VM BD

Fecha: 2026-06-29

## Objetivo

Extender la observabilidad existente del cluster a servidores externos sin depender de Cloud Logging costoso.

## VM APP

- Instalar `node_exporter` con Ansible en puerto `9100`.
- Mantener puerto `9100` accesible solo por red privada/VPC.
- Preparar Filebeat para leer `/var/lib/docker/containers/*/*.log`.
- Enviar Filebeat a Logstash privado cuando se confirme endpoint.
- Opcional: agregar cAdvisor si se requieren metricas por contenedor Docker.

## VM BD

- Instalar `node_exporter` con Ansible en puerto `9100`.
- Preparar `postgres_exporter` en puerto `9187` usando `DATA_SOURCE_NAME` runtime fuera de Git.
- Preparar Filebeat para logs Docker/PostgreSQL.
- No reiniciar ni destruir el contenedor PostgreSQL existente.

## Prometheus

Targets sugeridos cuando existan IPs:

```yaml
- job_name: vm-app-node
  static_configs:
    - targets: ["APP_VM_INTERNAL_IP:9100"]

- job_name: vm-db-node
  static_configs:
    - targets: ["10.128.0.3:9100"]

- job_name: vm-db-postgres
  static_configs:
    - targets: ["10.128.0.3:9187"]
```

No abrir exporters publicamente.

## ELK

- Filebeat en VM APP y VM BD debe enviar a Logstash por IP privada.
- No habilitar Cloud Logging adicional salvo aprobacion de costos.

## Estado

Preparado en Ansible:

- `infra/ansible/roles/node-exporter`
- `infra/ansible/roles/logging-agent`
- `infra/ansible/roles/monitoring-exporters`
