# ELK Stack

## Objetivo

ELK centraliza logs de Kubernetes, gateway, microservicios y VMs externas.

Arquitectura propuesta:

- Elasticsearch almacena indices.
- Logstash procesa y normaliza eventos.
- Kibana visualiza busquedas y dashboards.
- Filebeat recolecta logs de contenedores como DaemonSet.
- VMs externas pueden usar Filebeat opcional apuntando a Logstash.

## Instalacion propuesta con Helm

No ejecutar hasta tener autorizacion y GKE con nodos activos:

```bash
helm repo add elastic https://helm.elastic.co
helm repo update
helm upgrade --install elasticsearch elastic/elasticsearch -n logging --create-namespace -f observability/elk/elasticsearch-values.yaml
helm upgrade --install kibana elastic/kibana -n logging -f observability/elk/kibana-values.yaml
helm upgrade --install filebeat elastic/filebeat -n logging -f observability/elk/filebeat-values.yaml
```

`logstash.conf` es el pipeline base. Antes de instalar Logstash se debe envolver ese pipeline en un values file compatible con el chart elegido o crear el ConfigMap correspondiente. No ejecutar un `helm upgrade --install logstash` hasta cerrar ese ajuste.

## Indices esperados

- `quetxal-k8s-*`
- `quetxal-gateway-*`
- `quetxal-audit-*`
- `quetxal-transactional-*`
- `quetxal-vm-*`

## Logs de auditoria

El panel de auditoria transaccional vive en base de datos. ELK debe recibir logs de aplicacion relacionados con acciones administrativas, errores de gateway y operaciones protegidas. No debe reemplazar la base transaccional de auditoria.

## Port-forward Kibana

```bash
kubectl port-forward -n logging svc/kibana-kibana 5601:5601
```

Abrir:

```text
http://localhost:5601
```

## Capturas pendientes

- Kibana Discover con logs de `quetxal-tv-prod`.
- Filtro por gateway.
- Filtro por errores 4xx/5xx.
- Logs de una accion administrativa auditada.
- Dashboard de volumen de logs.

## Validaciones seguras

```bash
kubectl apply --dry-run=client -k k8s
```

No ejecutar `helm install`, `helm upgrade` ni `kubectl apply` real sin autorizacion.
