# Prometheus y Grafana

## Objetivo

Este directorio define la base reproducible para instalar metricas de Quetxal TV en GKE sin ejecutar la instalacion desde el repositorio.

Arquitectura propuesta:

- `kube-prometheus-stack` recolecta metricas del cluster, nodos, pods y servicios.
- `ServiceMonitor` descubre gateway y microservicios cuando expongan metricas HTTP.
- `node-exporter` en VMs externas publica metricas del servidor PostgreSQL externo.
- Grafana usa dashboards versionados en `observability/grafana/dashboards/`.

## Instalacion propuesta con Helm

No ejecutar hasta tener autorizacion y GKE con nodos activos:

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm upgrade --install quetxal-monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  -f observability/prometheus/prometheus-values.yaml
```

## ServiceMonitors

Los archivos en `service-monitors/` son plantillas. Solo funcionaran si los servicios exponen endpoints Prometheus compatibles, por ejemplo `/metrics`.

## Port-forward Grafana

```bash
kubectl port-forward -n monitoring svc/quetxal-monitoring-grafana 3001:80
```

Abrir:

```text
http://localhost:3001
```

## Capturas pendientes

- Dashboard general de cluster.
- Pods de `quetxal-tv-prod`.
- Gateway API: latencia, tasa de errores y trafico.
- CPU, memoria y red por deployment.
- VM externa con node-exporter.

## Validaciones seguras

```bash
kubectl apply --dry-run=client -k k8s
```

No ejecutar `helm install`, `helm upgrade` ni `kubectl apply` real sin autorizacion.
