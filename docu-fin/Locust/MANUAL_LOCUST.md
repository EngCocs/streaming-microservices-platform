# Manual de pruebas de carga con Locust

Proyecto: **Quetxal TV - Software Avanzado - Fase 3**

---

## 1. Objetivo del manual

Documentar el uso de **Locust** para ejecutar pruebas de carga sobre la plataforma Quetxal TV, simulando usuarios concurrentes y flujos reales de navegación.

---

## 2. Qué es Locust

**Locust** es una herramienta de pruebas de carga basada en Python. Permite definir usuarios virtuales mediante código y simular comportamientos reales como:

- Consultar catálogo.
- Iniciar sesión.
- Consultar planes.
- Reproducir contenido.
- Consultar recomendaciones.
- Ejecutar endpoints de gateway.

Locust permite ejecutar pruebas desde una interfaz web o en modo headless para generar reportes HTML.

---

## 3. Cómo funciona Locust

Locust define clases de usuario que heredan de `HttpUser`. Cada usuario virtual ejecuta tareas decoradas con `@task`.

Ejemplo conceptual:

```python
from locust import HttpUser, task, between

class QuetxalUser(HttpUser):
    wait_time = between(1, 3)

    @task
    def catalog(self):
        self.client.get("/api/catalog?page=1&pageSize=5")
```

---

## 4. Escenarios recomendados para el proyecto

### 4.1 Escenario 1: Home y catálogo

Flujo:

1. Abrir `/`.
2. Consultar `/docs`.
3. Consultar `/api/catalog?page=1&pageSize=5`.

### 4.2 Escenario 2: Planes y suscripción

Flujo:

1. Consultar `/api/plans?currency=GTQ`.
2. Consultar `/api/subscriptions/current`.

Si requiere autenticación, se acepta `401` o `403` como respuesta funcional. No se aceptan `502`, `503` o errores de conexión.

### 4.3 Escenario 3: Playback

Flujo:

1. Consultar `/api/playback/recent?profileId=1`.
2. Consultar `/api/playback/resume/<content_id>`.
3. Enviar progreso a `/api/playback/progress`.

### 4.4 Escenario 4: Recomendaciones

Flujo:

1. Consultar `/api/catalog/recommendations/for-you?profileId=1&limit=12`.

---

## 5. Preparación

### 5.1 Verificar que la app responde

```cmd
curl.exe -I http://104.197.197.169
curl.exe http://104.197.197.169/docs
curl.exe "http://104.197.197.169/api/catalog?page=1&pageSize=5"
```

![alt text](image.png)

Guardar como:



---

### 5.2 Instalar Locust

En entorno local con Python:

```cmd
python --version
pip install locust
locust --version
```
![alt text](image-1.png)



---

## 6. Archivo de prueba sugerido

Crear archivo:

```cmd
notepad locustfile.py
```

Contenido sugerido:

```python
from locust import HttpUser, task, between

class QuetxalTvUser(HttpUser):
    wait_time = between(1, 3)

    @task(4)
    def home(self):
        self.client.get("/", name="GET /")

    @task(4)
    def catalog(self):
        self.client.get("/api/catalog?page=1&pageSize=5", name="GET /api/catalog")

    @task(2)
    def docs(self):
        self.client.get("/docs", name="GET /docs")

    @task(2)
    def plans(self):
        self.client.get("/api/plans?currency=GTQ", name="GET /api/plans")

    @task(1)
    def recommendations(self):
        self.client.get(
            "/api/catalog/recommendations/for-you?profileId=1&limit=12",
            name="GET /api/catalog/recommendations"
        )

    @task(1)
    def playback_recent(self):
        self.client.get("/api/playback/recent?profileId=1", name="GET /api/playback/recent")
```

Nota: si algunos endpoints requieren autenticación, pueden devolver `401` o `403`. Para la prueba de disponibilidad, el objetivo principal es evitar `502`, `503`, timeouts o errores de conexión.

---

## 7. Ejecución con interfaz web

Comando:

```cmd
python -m locust -f locustfile.py --host http://104.197.197.169
```

Abrir:

```text
http://localhost:8089
```

Parámetros sugeridos:

```text
Number of users: 50
Spawn rate: 5
Host: http://104.197.197.169
```

![alt text](image-2.png)

![alt text](image-3.png)


---

## 8. Ejecución headless con reporte HTML

Prueba pequeña:

```cmd
locust -f locustfile.py --host http://104.197.197.169 --headless -u 25 -r 5 -t 3m --html docs\fase3\evidencias\locust-report-25-users.html
```

Prueba media:

```cmd
locust -f locustfile.py --host http://104.197.197.169 --headless -u 50 -r 10 -t 5m --html docs\fase3\evidencias\locust-report-50-users.html
```

Prueba alta controlada:

```cmd
locust -f locustfile.py --host http://104.197.197.169 --headless -u 100 -r 10 -t 5m --html docs\fase3\evidencias\locust-report-100-users.html
```

![alt text](image-4.png)




## 11. Criterios de interpretación

### 11.1 Prueba saludable

Se considera saludable si:

- La app responde durante toda la prueba.
- No hay errores `502` o `503` persistentes.
- El porcentaje de fallos es bajo o justificado.
- Las respuestas `401` o `403` se explican como endpoints protegidos.
- La latencia p95 se mantiene dentro de un rango aceptable para la demo.

### 11.2 Prueba con problemas

Se debe revisar si aparecen:

- `502 Bad Gateway`.
- `503 Service Unavailable`.
- `Connection refused`.
- Timeouts.
- Reinicios de contenedores.
- Saturación de CPU/memoria en Grafana.

---

## 12. Monitoreo durante la prueba

Mientras Locust corre, abrir Grafana y revisar:

- CPU de pods.
- Memoria de pods.
- Reinicios.
- Uso de red.
- Estado del gateway.

Comandos complementarios:

```cmd
kubectl get pods -n quetxal-tv-prod
kubectl top pods -n quetxal-tv-prod
```

Si `kubectl top` no está disponible, usar Grafana/Prometheus.

---


## 14. Conclusión

Locust permite validar la capacidad del sistema bajo carga simulando usuarios concurrentes. En este proyecto ayuda a comprobar estabilidad de gateway, frontend y microservicios, además de complementar la observabilidad con Prometheus, Grafana y ELK.
