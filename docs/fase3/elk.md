# ELK

## Que es

ELK centraliza logs con Elasticsearch, Logstash y Kibana. Filebeat recolecta logs de contenedores.

## Como funciona en este proyecto

La configuracion base esta en `observability/elk`. Se documentan indices para logs de Kubernetes, gateway, auditoria y logs transaccionales.

## Archivos involucrados

- `observability/elk/README.md`
- `observability/elk/elasticsearch-values.yaml`
- `observability/elk/logstash.conf`
- `observability/elk/kibana-values.yaml`
- `observability/elk/filebeat-values.yaml`

## Comandos de validacion

```bash
kubectl apply --dry-run=client -k k8s
```

## Comandos para cuando GKE este encendido

```bash
helm repo add elastic https://helm.elastic.co
helm repo update
kubectl port-forward -n logging svc/kibana-kibana 5601:5601
```

La instalacion de Logstash requiere convertir `observability/elk/logstash.conf` a values del chart o ConfigMap antes de ejecutar Helm.

## Comandos que NO deben ejecutarse sin autorizacion

```bash
helm upgrade --install elasticsearch ...
helm upgrade --install logstash ...
helm upgrade --install kibana ...
helm upgrade --install filebeat ...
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
- Logstash requiere convertir `logstash.conf` al formato exacto esperado por el chart elegido antes de instalar.
