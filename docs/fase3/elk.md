# ELK

## Que es

ELK centraliza logs con Elasticsearch, Logstash y Kibana. Filebeat recolecta logs de contenedores.

## Como funciona en este proyecto

La configuracion esta en `observability/elk`. Incluye manifests Kustomize para namespace `logging`, Elasticsearch single-node, Logstash, Kibana y Filebeat.

## Archivos involucrados

- `observability/elk/README.md`
- `observability/elk/kustomization.yaml`
- `observability/elk/namespace.yaml`
- `observability/elk/elasticsearch.yaml`
- `observability/elk/logstash.yaml`
- `observability/elk/kibana.yaml`
- `observability/elk/filebeat.yaml`
- `observability/elk/elasticsearch-values.yaml`
- `observability/elk/logstash.conf`
- `observability/elk/kibana-values.yaml`
- `observability/elk/filebeat-values.yaml`

## Comandos de validacion

```bash
kubectl apply --dry-run=client -k k8s
kubectl apply --dry-run=client -k observability/elk
```

## Estado de instalacion Fase 3

ELK minimo fue instalado en GKE:

- Namespace: `logging`.
- Elasticsearch: `1/1 Running`.
- Logstash: `1/1 Running`.
- Kibana: `1/1 Running`.
- Filebeat: DaemonSet `Running` en nodos.
- Elasticsearch reporta `yellow`, esperado para single-node/demo con replicas no asignadas.

Evidencias:

- `docs/fase3/evidencias/elk-pods.txt`
- `docs/fase3/evidencias/elk-services.txt`
- `docs/fase3/evidencias/elk-health.txt`
- `docs/fase3/evidencias/elk-indices.txt`
- `docs/fase3/evidencias/logging-pods-after-functional-fix.txt`
- `docs/fase3/evidencias/elk-health-after-functional-fix.txt`
- `docs/fase3/evidencias/elk-indices-after-functional-fix.txt`

Validacion posterior al fix funcional del 2026-06-28:

- Elasticsearch, Logstash, Kibana y Filebeat quedaron `Running`.
- Se uso port-forward temporal a `svc/elasticsearch 9200:9200` para consultar `_cluster/health` y `_cat/indices`.
- Elasticsearch siguio `yellow`, esperado en single-node/demo por replicas no asignadas.

Validacion posterior al browser functional fix del 2026-06-28:

- Pods de `logging` quedaron `Running`.
- Se consulto Elasticsearch desde el pod `deployment/elasticsearch`, sin exponer el servicio publicamente.
- Elasticsearch siguio `yellow`, esperado en single-node/demo por replicas no asignadas.
- Indices `filebeat-*` contienen logs recientes, incluyendo `filebeat-2026.06.29`.

Evidencias:

- `docs/fase3/evidencias/logging-pods-after-browser-fix.txt`
- `docs/fase3/evidencias/elasticsearch-health-after-browser-fix.txt`
- `docs/fase3/evidencias/elasticsearch-indices-after-browser-fix.txt`

## Comandos para acceso y capturas

```bash
kubectl port-forward -n logging svc/kibana 5601:5601
kubectl port-forward -n logging svc/elasticsearch 9200:9200
```

Abrir Kibana en `http://localhost:5601`, crear Data View `filebeat-*` y usar Discover.

## Comandos que NO deben ejecutarse sin autorizacion

```bash
kubectl delete -k observability/elk
kubectl apply -k k8s
```

## Capturas pendientes

- Kibana Discover.
- Logs del namespace `quetxal-tv-prod`.
- Filtro por gateway.
- Filtro por errores.
- Logs de auditoria o accion administrativa.

## Riesgos

- ELK puede consumir mas recursos que el cluster minimo.
- La instalacion usa `emptyDir`; es suficiente para demo/entrega, no para persistencia productiva.
- No exponer Kibana publicamente; usar port-forward.
