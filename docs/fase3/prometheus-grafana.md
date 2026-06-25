# Prometheus y Grafana

## Que es

Prometheus recolecta metricas y Grafana las visualiza en dashboards.

## Como funciona en este proyecto

Se propone instalar `kube-prometheus-stack` con Helm. Los dashboards base quedan versionados en `observability/grafana/dashboards`.

## Archivos involucrados

- `observability/prometheus/prometheus-values.yaml`
- `observability/prometheus/service-monitors/*.yaml`
- `observability/grafana/dashboards/*.json`
- `observability/exporters/README.md`

## Comandos de validacion

```bash
kubectl apply --dry-run=client -k k8s
```

## Comandos para cuando GKE este encendido

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm upgrade --install quetxal-monitoring prometheus-community/kube-prometheus-stack --namespace monitoring --create-namespace -f observability/prometheus/prometheus-values.yaml
kubectl port-forward -n monitoring svc/quetxal-monitoring-grafana 3001:80
```

## Comandos que NO deben ejecutarse sin autorizacion

```bash
helm upgrade --install quetxal-monitoring ...
kubectl apply -f observability/prometheus/service-monitors
```

## Capturas pendientes

- Cluster dashboard.
- Pods y deployments.
- Gateway API.
- CPU/memoria/red.
- Node exporter de VM externa.

## Riesgos

- ServiceMonitor requiere CRDs instaladas por kube-prometheus-stack.
- Gateway/microservicios deben exponer metricas reales para dashboards API completos.
