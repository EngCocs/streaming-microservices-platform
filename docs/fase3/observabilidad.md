# Observabilidad cluster y VMs

## Cluster

- Prometheus/Grafana monitorean Kubernetes.
- ELK recolecta logs del cluster segun despliegues existentes.

## VM APP

- `node_exporter` por Ansible en `9100`.
- Filebeat preparado para logs Docker, deshabilitado hasta confirmar Logstash privado.
- Docker Compose expone solo reverse proxy publicamente.

## VM BD

- `node_exporter` por Ansible en `9100`.
- `postgres_exporter` preparado en `9187` y deshabilitado por defecto.
- Filebeat preparado para logs PostgreSQL/Docker.

## Firewall

Exporters deben permanecer privados dentro de la VPC. No abrir `9100` ni `9187` a internet.
