# ELK Stack

## Objetivo

ELK centraliza logs de Kubernetes, gateway, microservicios y VMs externas.

Arquitectura propuesta:

- Elasticsearch almacena indices.
- Logstash procesa y normaliza eventos.
- Kibana visualiza busquedas y dashboards.
- Filebeat recolecta logs de contenedores como DaemonSet.
- VMs externas pueden usar Filebeat opcional apuntando a Logstash.

## Instalacion minima aplicada en Fase 3

Para la entrega se usa una instalacion minima con Kustomize en `observability/elk`:

- `namespace.yaml`: namespace `logging`.
- `elasticsearch.yaml`: Elasticsearch single-node con `emptyDir`.
- `logstash.yaml`: pipeline Beats -> Elasticsearch.
- `filebeat.yaml`: DaemonSet recolectando logs de contenedores.
- `kibana.yaml`: Kibana interno tipo `ClusterIP`.
- `kustomization.yaml`: agrupa todos los recursos.

Validar:

```bash
kubectl apply --dry-run=client -k observability/elk
```

Aplicar solo con GKE encendido y autorizacion:

```bash
kubectl apply -k observability/elk
```

No se expone Kibana publicamente. Usar port-forward.

## Indices esperados

- `filebeat-*`
- indices internos de Kibana/Elastic para alertas y estado.

## Logs de auditoria

El panel de auditoria transaccional vive en base de datos. ELK debe recibir logs de aplicacion relacionados con acciones administrativas, errores de gateway y operaciones protegidas. No debe reemplazar la base transaccional de auditoria.

## Port-forward Kibana

```bash
kubectl port-forward -n logging svc/kibana 5601:5601
kubectl port-forward -n logging svc/elasticsearch 9200:9200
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
kubectl apply --dry-run=client -k observability/elk
```

## Apagado controlado despues de calificacion

ELK consume recursos. Para liberar capacidad despues de la calificacion, usar con autorizacion:

```bash
kubectl delete -k observability/elk
```

No ejecutar `kubectl apply` o `kubectl delete` real sin autorizacion operativa.
