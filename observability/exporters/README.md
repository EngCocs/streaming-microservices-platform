# Exporters

## VM externa PostgreSQL

La VM externa de base de datos debe exponer `node-exporter` solo en red privada. El rol Ansible `infra/ansible/roles/node-exporter` instala el servicio.

Puerto esperado:

```text
9100/tcp
```

No abrir este puerto a Internet. Prometheus debe alcanzarlo por red privada o por la topologia definida en Terraform.

## PostgreSQL exporter

Pendiente opcional: agregar `postgres_exporter` cuando la DB externa este estable. Debe usar usuario de solo lectura y Secret fuera del repo.

## Capturas pendientes

- Target de node-exporter en Prometheus.
- CPU/memoria/disco de VM DB en Grafana.
- Estado de scraping sin errores.
