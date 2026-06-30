# Manual de operaciones del Stack ELK

Proyecto: **Quetxal TV - Software Avanzado - Fase 3**

---

## 1. Objetivo del manual

Documentar la función, arquitectura y operación del stack **ELK** para recolección, almacenamiento, procesamiento y visualización de logs del sistema.

---

## 2. Qué es ELK

ELK es un stack de observabilidad compuesto por:

### 2.1 Elasticsearch

Motor de búsqueda y almacenamiento distribuido. En este proyecto almacena e indexa logs generados por contenedores y servicios.

### 2.2 Logstash

Herramienta de procesamiento de datos. Recibe logs, los filtra, transforma y envía a Elasticsearch.

### 2.3 Kibana

Interfaz web para consultar, filtrar y visualizar logs almacenados en Elasticsearch.

En muchas arquitecturas también se usa **Filebeat** como agente liviano para recolectar logs de archivos o contenedores y enviarlos hacia Logstash o Elasticsearch.

---

## 3. Arquitectura de logs del proyecto

```text
Microservicios / Pods / Contenedores
        │
        ▼
Filebeat / Streams de contenedores
        │
        ▼
Logstash
        │
        ▼
Elasticsearch
        │
        ▼
Kibana
```

Namespace utilizado:

```text
logging
```

Componentes esperados:

```text
elasticsearch
logstash
kibana
filebeat
```

---

## 4. Configuración paso a paso

### 4.1 Verificar namespace de logging

```cmd
kubectl get ns
```

Debe aparecer:

```text
logging
```

![alt text](image.png)


---

### 4.2 Ver pods de ELK

```cmd
kubectl get pods -n logging -o wide
```

Resultado esperado:

```text
elasticsearch   Running
logstash        Running
kibana          Running
filebeat        Running
```

![alt text](image-1.png)


---

### 4.3 Ver servicios de ELK

```cmd
kubectl get svc -n logging
```

![alt text](image-2.png)



---

### 4.4 Revisar logs de Elasticsearch

```cmd
kubectl logs -n logging svc/elasticsearch --tail=100
```

Si el servicio no permite logs directamente, obtener el pod:

```cmd
kubectl get pods -n logging
```

Luego:

```cmd
kubectl logs -n logging POD_ELASTICSEARCH --tail=100
```

![alt text](image-3.png)



---

### 4.5 Revisar logs de Logstash

```cmd
kubectl logs -n logging svc/logstash --tail=100
```

O por pod:

```cmd
kubectl logs -n logging POD_LOGSTASH --tail=100
```

![alt text](image-4.png)


---

## 5. Acceder a Kibana

Ejecutar port-forward:

```cmd
kubectl port-forward -n logging svc/kibana 5601:5601
```

Abrir en navegador:

```text
http://localhost:5601
```

![alt text](image-5.png)

```

---

## 6. Validar indexación de logs

### 6.1 Acceder a Discover

En Kibana:

```text
Menu lateral → Analytics → Discover
```

Si pide crear Data View, usar un patrón como:

```text
filebeat-*
logs-*
logstash-*
```

El patrón exacto depende de la configuración aplicada.

### 6.2 Buscar logs transaccionales o de auditoría

Filtros sugeridos en Kibana:

```text
namespace: quetxal-tv-prod
```

```text
message: gateway
```

```text
message: auth
```

```text
message: catalog
```

```text
message: payment
```

```text
message: audit
```

![alt text](image-6.png)


---


## 10. Conclusión

El stack ELK permite centralizar los logs de la plataforma, facilitando auditoría, diagnóstico de errores y trazabilidad de transacciones. En el proyecto se utiliza para observar eventos generados por microservicios y componentes desplegados en Kubernetes.
