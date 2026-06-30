# Grafana

## Objetivo

Grafana visualiza metricas de GKE, gateway, microservicios y VMs externas. Los dashboards base estan versionados en `dashboards/`.

## Como funciona en este proyecto

Grafana se instala como parte de `kube-prometheus-stack` usando `observability/prometheus/prometheus-values.yaml`. Los JSON de `dashboards/` se importan manualmente o mediante sidecar cuando se creen ConfigMaps de dashboards.

## Dashboards incluidos

- `quetxal-tv-overview.json`: resumen de salud del sistema.
- `kubernetes-cluster.json`: vista base de cluster y workloads.
- `gateway-api.json`: trafico, errores y latencia del API Gateway.

## Importacion manual

1. Abrir Grafana con port-forward.
2. Ir a Dashboards.
3. Importar cada JSON.
4. Seleccionar datasource Prometheus.

## Validacion futura

```bash
kubectl port-forward -n monitoring svc/quetxal-monitoring-grafana 3001:80
```

No ejecutar port-forward ni instalar Helm si GKE esta apagado.

## Capturas pendientes

- Overview de Quetxal TV.
- Estado de deployments.
- CPU/memoria/red.
- Gateway con requests y errores.
