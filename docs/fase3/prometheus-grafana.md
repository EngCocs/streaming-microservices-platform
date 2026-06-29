# Prometheus y Grafana

## Que es

Prometheus recolecta metricas y Grafana las visualiza en dashboards.

## Como funciona en este proyecto

Se instalo `kube-prometheus-stack` con Helm release `quetxal-monitoring` en namespace `monitoring`. Los dashboards base quedan versionados en `observability/grafana/dashboards`.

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
kubectl port-forward -n monitoring svc/quetxal-monitoring-kube-pr-prometheus 9090:9090
```

## Estado de instalacion Fase 3

- Helm release: `quetxal-monitoring`.
- Namespace: `monitoring`.
- Grafana, Prometheus, Alertmanager, kube-state-metrics y node-exporter estan `Running`.

Evidencias:

- `docs/fase3/evidencias/monitoring-pods.txt`
- `docs/fase3/evidencias/monitoring-services.txt`
- `docs/fase3/evidencias/helm-monitoring.txt`
- `docs/fase3/evidencias/monitoring-pods-after-functional-fix.txt`

Validacion posterior al fix funcional del 2026-06-28:

- Alertmanager, Prometheus, Grafana, operator, kube-state-metrics y node-exporter quedaron `Running`.
- No se reinstalo monitoring; solo se valido estado.

Validacion posterior al browser functional fix del 2026-06-28:

- Alertmanager, Prometheus, Grafana, operator, kube-state-metrics y node-exporter siguen `Running`.
- No se reinstalo monitoring; solo se valido estado.
- Evidencia: `docs/fase3/evidencias/monitoring-pods-after-browser-fix.txt`.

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
