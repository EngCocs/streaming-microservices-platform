# Manual de monitoreo con Prometheus y Grafana

Proyecto: **Quetxal TV - Software Avanzado - Fase 3**

---

## 1. Objetivo del manual

Documentar el uso de **Prometheus** y **Grafana** para recolectar, almacenar y visualizar métricas del sistema.

---

## 2. Qué es Prometheus

**Prometheus** es una plataforma de monitoreo basada en series temporales. Su modelo de recolección es activo: Prometheus consulta periódicamente endpoints HTTP de métricas mediante un proceso llamado **scraping**.

Ejemplos de métricas:

- CPU.
- Memoria.
- Uso de red.
- Reinicios de pods.
- Estado de nodos.
- Latencia.
- Disponibilidad de targets.

---

## 3. Qué es Grafana

**Grafana** es una herramienta de visualización de datos. Permite construir dashboards conectados a fuentes de datos como Prometheus.

En este proyecto se usa Grafana para visualizar telemetría viva del clúster GKE y, cuando hay exporters externos, también de VMs.

---

## 4. Arquitectura de monitoreo

```text
Pods / Nodos / Exporters
        │
        ▼
Prometheus Scrape
        │
        ▼
Prometheus TSDB
        │
        ▼
Grafana Dashboards
```

Namespace utilizado:

```text
monitoring
```

Release Helm conocido:

```text
quetxal-monitoring
```

---

## 5. Componentes esperados

```text
Prometheus Server
Grafana
Alertmanager
kube-state-metrics
node-exporter
service monitors
```

En VM APP también se activó `node_exporter` para exponer métricas del servidor externo.

---

## 6. Configuración paso a paso

### 6.1 Ver namespace de monitoreo

```cmd
kubectl get ns
```

Debe aparecer:

```text
monitoring
```

![alt text](image.png)


---

### 6.2 Ver pods de monitoreo

```cmd
kubectl get pods -n monitoring -o wide
```

![alt text](image-1.png)



---

### 6.3 Ver servicios de monitoreo

```cmd
kubectl get svc -n monitoring
```

![alt text](image-2.png)



---

### 6.4 Ver release Helm

```cmd
helm list -n monitoring
```
![alt text](image-3.png)



---

## 7. Acceder a Grafana

Ejecutar:

```cmd
kubectl port-forward -n monitoring svc/quetxal-monitoring-grafana 3001:80
```

Abrir:

```text
http://localhost:3001
```

![alt text](image-4.png)


---

## 8. Acceder a Prometheus

Ejecutar:

```cmd
kubectl port-forward -n monitoring svc/quetxal-monitoring-kube-pr-prometheus 9090:9090
```

Abrir:

```text
http://localhost:9090
```

![alt text](image-5.png)



---

## 9. Ver targets de Prometheus

En navegador:

```text
http://localhost:9090/targets
```

Debe mostrar targets `UP`.

![alt text](image-6.png)


---

## 10. Consultas útiles en Prometheus

### 10.1 Estado de pods

```promql
kube_pod_status_phase
```
![alt text](image-7.png)

### 10.2 Uso de CPU por contenedor

```promql
rate(container_cpu_usage_seconds_total[5m])
```

![alt text](image-8.png)

### 10.3 Memoria por contenedor

```promql
container_memory_usage_bytes
```
![alt text](image-9.png)

### 10.4 Reinicios de pods

```promql
kube_pod_container_status_restarts_total
```
![alt text](image-10.png)


---


---

## 16. Conclusión

Prometheus y Grafana permiten monitorear el estado operativo de la plataforma mediante métricas en tiempo real. Esto facilita detectar fallos, uso excesivo de recursos, reinicios de pods y degradación del servicio.
