# Observabilidad

## Que es

La observabilidad cubre metricas, logs, dashboards, smoke tests y pruebas de carga para demostrar el comportamiento de Quetxal TV en nube.

## Como funciona en este proyecto

- Prometheus/Grafana quedan en `observability/prometheus` y `observability/grafana`.
- ELK queda en `observability/elk`.
- Locust queda en `load-tests`.
- Smoke tests quedan en `scripts/smoke-tests.sh` y `scripts/smoke-tests.ps1`.

## Archivos involucrados

- `observability/prometheus/README.md`
- `observability/grafana/README.md`
- `observability/elk/README.md`
- `load-tests/locustfile.py`
- `scripts/smoke-tests.sh`
- `scripts/smoke-tests.ps1`

## Comandos de validacion

```bash
kubectl apply --dry-run=client -k k8s
docker compose config --quiet
python -m py_compile load-tests/locustfile.py
```

## Comandos prohibidos sin autorizacion

```bash
helm install
helm upgrade
kubectl apply -k k8s
terraform apply
terraform destroy
ansible-playbook -i inventories/production.ini
```

## Capturas pendientes

- GKE workloads.
- Grafana overview.
- Kibana Discover.
- Locust HTML.
- Smoke tests exitosos.

## Riesgos

- GKE con 0 nodos no permite validar Prometheus/ELK reales.
- ELK puede requerir mas memoria que el cluster minimo.
- Los microservicios gRPC aun no exponen `/metrics` HTTP por defecto.
