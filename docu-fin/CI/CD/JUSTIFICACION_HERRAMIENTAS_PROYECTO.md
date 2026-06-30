# Justificación de Herramientas Utilizadas en el Proyecto

**Proyecto:** Quetxal TV  
**Curso:** Software Avanzado  
**Fase:** Proyecto Fase 3 - Vacaciones de Junio 2026  
**Objetivo del documento:** justificar técnicamente las herramientas, plataformas y tecnologías utilizadas para el despliegue, operación, monitoreo, pruebas y automatización del sistema.

---

## 1. Enfoque general de la arquitectura

El proyecto se diseñó bajo un enfoque de arquitectura distribuida basada en microservicios, infraestructura como código, automatización de despliegues, observabilidad y separación de responsabilidades entre ambientes de ejecución.

La arquitectura final contempla dos formas principales de despliegue:

1. **Despliegue en VM APP mediante Docker Compose**, usado para demostrar una instalación funcional en una máquina virtual tradicional.
2. **Despliegue en GKE mediante Kubernetes**, usado para demostrar orquestación de contenedores, escalabilidad, administración declarativa y operación cloud-native.

Además, se utilizó una **VM BD externa** para PostgreSQL, evitando que las bases de datos estén embebidas dentro del clúster de Kubernetes o dentro de la VM APP. Esta decisión fortalece la separación de responsabilidades, facilita la administración de datos y permite demostrar una arquitectura más realista para producción.

---

## 2. Google Cloud Platform

### Herramienta utilizada

**Google Cloud Platform (GCP)**

### Justificación

GCP se utilizó como proveedor cloud principal porque permite integrar de forma centralizada los recursos necesarios para el proyecto: máquinas virtuales, clúster Kubernetes, redes, reglas de firewall, service accounts, buckets de almacenamiento y monitoreo. Esta plataforma facilita la construcción de una arquitectura empresarial moderna, donde los recursos pueden administrarse de forma declarativa y automatizada.

### Por qué fue adecuada para el proyecto

GCP fue adecuada porque permitió desplegar tanto infraestructura tradicional basada en VMs como infraestructura cloud-native basada en GKE. Esto permitió cumplir con los requerimientos de demostrar una aplicación desplegada en Kubernetes y también en una VM con Docker Compose.

### Beneficio principal

Permitió integrar infraestructura, seguridad, red, almacenamiento y despliegue en una sola plataforma cloud.

---

## 3. Terraform

### Herramienta utilizada

**Terraform**

### Justificación

Terraform se utilizó para implementar infraestructura como código. Su propósito fue definir, versionar y administrar los recursos cloud del proyecto mediante archivos declarativos. En lugar de crear recursos manualmente desde la consola de GCP, Terraform permite describir la infraestructura esperada y aplicarla de forma controlada.

### Cómo aporta al proyecto

Terraform permite crear y mantener recursos como:

- VM APP.
- Service Account de ejecución.
- Reglas de firewall.
- Permisos IAM.
- Configuración base de red.
- Relación con buckets y recursos externos.

### Por qué se eligió

Se eligió porque es una herramienta estándar en DevOps para aprovisionamiento declarativo. Además, permite verificar diferencias entre el estado real y el estado definido en código mediante `terraform plan`.

### Ventajas

- Infraestructura reproducible.
- Control de cambios mediante Git.
- Validación previa con `terraform validate` y `terraform plan`.
- Gestión del archivo de estado para conocer los recursos creados.
- Menor dependencia de configuraciones manuales.

### Riesgo controlado

Terraform modifica infraestructura real, por lo que debe usarse con cuidado. En el proyecto se recomienda validar con `terraform plan` antes de aplicar cambios.

---

## 4. Ansible

### Herramienta utilizada

**Ansible**

### Justificación

Ansible se utilizó para automatizar la configuración de las máquinas virtuales. A diferencia de Terraform, que crea infraestructura, Ansible configura el sistema operativo y prepara el entorno de ejecución.

### Cómo aporta al proyecto

Ansible permite instalar y configurar herramientas dentro de las VMs, tales como:

- Docker.
- Docker Compose.
- node_exporter.
- Dependencias base del sistema.
- Directorios de despliegue.
- Configuración para ejecutar los contenedores de la aplicación.

### Por qué se eligió

Se eligió porque trabaja de forma **agentless**, es decir, no requiere instalar un agente dentro de la VM. Ansible se conecta por SSH y ejecuta las tareas definidas en playbooks.

### Ventajas

- Automatización simple mediante YAML.
- Reutilización de playbooks y roles.
- Ejecución remota por SSH.
- Integración natural con GitHub Actions.
- Permite tareas idempotentes: si algo ya está instalado, no lo reinstala innecesariamente.

### Diferencia con Terraform

Terraform crea la infraestructura; Ansible configura lo que vive dentro de esa infraestructura. En el proyecto ambas herramientas se complementan.

---

## 5. GitHub Actions

### Herramienta utilizada

**GitHub Actions**

### Justificación

GitHub Actions se utilizó como herramienta de CI/CD para automatizar los flujos de build, publicación y despliegue. Al estar integrado directamente con GitHub, permite ejecutar pipelines cuando se realiza un push, merge o tag.

### Cómo aporta al proyecto

GitHub Actions automatiza:

- Construcción de imágenes Docker.
- Publicación de imágenes en GHCR.
- Despliegue en VM APP mediante SSH y Ansible.
- Despliegue en GKE mediante Kubernetes.
- Ejecución de smoke tests.
- Separación de flujos por rama y por tag.

### Por qué se eligió

Se eligió porque el repositorio del proyecto está en GitHub y la integración con workflows es directa. Además, permite manejar secretos mediante GitHub Secrets sin exponer credenciales en el código.

### Ventajas

- Automatización del despliegue.
- Evidencia clara de ejecución mediante logs.
- Manejo seguro de secretos.
- Separación de ambientes.
- Ejecución basada en eventos del repositorio.

### Flujo aplicado

- Push o merge a `develop`: despliegue hacia VM APP.
- Tag tipo `v*`: despliegue hacia GKE.

---

## 6. GitHub Container Registry

### Herramienta utilizada

**GHCR - GitHub Container Registry**

### Justificación

GHCR se utilizó como registro de imágenes Docker. Su función es almacenar las imágenes construidas por GitHub Actions para que luego puedan ser utilizadas por Docker Compose en la VM APP o por Kubernetes en GKE.

### Cómo aporta al proyecto

Los microservicios y el frontend se empaquetan como imágenes Docker. Estas imágenes se publican en GHCR y luego son descargadas por el entorno de despliegue correspondiente.

### Por qué se eligió

Se eligió porque está integrado con GitHub, simplifica la autenticación desde GitHub Actions y evita depender de un registro externo adicional.

### Ventajas

- Registro centralizado de imágenes.
- Integración con GitHub Actions.
- Versionamiento mediante tags.
- Reutilización de imágenes entre VM APP y GKE.

---

## 7. Docker

### Herramienta utilizada

**Docker**

### Justificación

Docker se utilizó para contenerizar los servicios del sistema. Cada microservicio puede ejecutarse con sus propias dependencias, configuración y entorno aislado.

### Cómo aporta al proyecto

Docker permite empaquetar:

- Frontend.
- API Gateway.
- Auth Service.
- Catalog Rating Service.
- Subscription Service.
- Playback Service.
- Notification Service.
- Servicios auxiliares como Redis.

### Por qué se eligió

Se eligió porque facilita la portabilidad entre ambientes. La misma imagen puede ejecutarse en local, en la VM APP o en Kubernetes.

### Ventajas

- Aislamiento de servicios.
- Reproducibilidad del entorno.
- Facilidad para despliegues.
- Menos conflictos entre dependencias.
- Integración directa con Docker Compose y Kubernetes.

---

## 8. Docker Compose

### Herramienta utilizada

**Docker Compose**

### Justificación

Docker Compose se utilizó para desplegar la aplicación completa en la VM APP. Permite definir varios servicios, redes, variables y dependencias en un solo archivo declarativo.

### Cómo aporta al proyecto

En la VM APP, Docker Compose levanta:

- Frontend.
- Reverse proxy.
- API Gateway.
- Microservicios.
- Redis.
- Servicios internos requeridos por la aplicación.

### Por qué se eligió

Se eligió porque es una solución adecuada para demostrar un despliegue multi-contenedor en una VM tradicional sin requerir Kubernetes.

### Ventajas

- Despliegue simple en una sola VM.
- Administración centralizada de contenedores.
- Comandos sencillos para levantar, detener y verificar servicios.
- Útil para ambientes de prueba, demostración y despliegues controlados.

### Decisión importante

No se ejecutan bases de datos dentro de la VM APP. La aplicación se conecta a la VM BD externa.

---

## 9. Kubernetes

### Herramienta utilizada

**Kubernetes**

### Justificación

Kubernetes se utilizó como orquestador de contenedores para el despliegue cloud-native del sistema. Permite administrar múltiples servicios, réplicas, configuraciones, secretos, networking interno y exposición mediante Ingress.

### Cómo aporta al proyecto

Kubernetes permite desplegar:

- Frontend.
- API Gateway.
- Microservicios.
- Redis.
- CronJobs.
- ConfigMaps.
- Secrets.
- Ingress.
- Observabilidad con Prometheus, Grafana y ELK.

### Por qué se eligió

Se eligió porque cumple con el requerimiento de desplegar la aplicación en un clúster GKE con recursos declarativos y separación de servicios.

### Ventajas

- Escalabilidad.
- Administración declarativa.
- Recuperación automática de pods.
- Separación por namespaces.
- Integración con Ingress.
- Uso de ConfigMaps y Secrets.

---

## 10. Google Kubernetes Engine

### Herramienta utilizada

**GKE - Google Kubernetes Engine**

### Justificación

GKE se utilizó como servicio administrado de Kubernetes en GCP. Permite ejecutar Kubernetes sin administrar manualmente todos los componentes internos del plano de control.

### Cómo aporta al proyecto

GKE permitió desplegar el sistema en un clúster administrado, exponerlo mediante Ingress y operar cargas de trabajo usando manifiestos Kubernetes.

### Por qué se eligió

Se eligió porque reduce la complejidad operativa frente a instalar Kubernetes manualmente en VMs. Además, se integra directamente con redes, IPs, load balancing e IAM de GCP.

### Ventajas

- Kubernetes administrado.
- Mejor integración con GCP.
- Administración de pods, deployments y services.
- Soporte para Ingress y balanceo.
- Adecuado para demostrar arquitectura cloud-native.

---

## 11. Ingress

### Herramienta utilizada

**Kubernetes Ingress**

### Justificación

Ingress se utilizó para exponer la aplicación desplegada en GKE hacia internet mediante reglas HTTP/HTTPS. En lugar de exponer cada microservicio directamente, Ingress centraliza la entrada al sistema.

### Cómo aporta al proyecto

Ingress permite dirigir tráfico hacia el frontend o gateway, funcionando como punto de entrada externo del clúster.

### Por qué se eligió

Se eligió porque es la forma recomendada de exponer aplicaciones HTTP en Kubernetes cuando se necesita un único punto de acceso público.

### Ventajas

- Punto único de entrada.
- Menor exposición directa de servicios.
- Integración con balanceo de carga.
- Preparación para HTTPS.

---

## 12. PostgreSQL externo

### Herramienta utilizada

**PostgreSQL en VM BD externa**

### Justificación

PostgreSQL se utilizó como motor de base de datos relacional para persistir la información principal del sistema. Se decidió ubicarlo en una VM BD externa para separar la capa de datos de la capa de aplicación.

### Cómo aporta al proyecto

La VM BD aloja bases como:

- `db_auth`.
- `db_catalog`.
- `subscription_fx_db`.
- `playback_db`.
- `notification_db`.

### Por qué se eligió

PostgreSQL es un motor robusto, confiable y ampliamente utilizado en aplicaciones empresariales. La separación en una VM externa facilita demostrar que ni GKE ni VM APP dependen de bases internas activas.

### Ventajas

- Persistencia confiable.
- Soporte para transacciones.
- Separación de responsabilidades.
- Mejor control operativo.
- Arquitectura más cercana a producción.

### Decisión importante

Las bases de datos internas de Kubernetes se dejaron sin uso o escaladas a cero para cumplir con la arquitectura solicitada.

---

## 13. Redis

### Herramienta utilizada

**Redis**

### Justificación

Redis se utilizó como componente auxiliar de alta velocidad para almacenamiento temporal, caché o coordinación interna entre servicios según la necesidad de la aplicación.

### Cómo aporta al proyecto

Redis permite manejar datos temporales de forma eficiente y reduce la carga directa sobre servicios o bases de datos relacionales.

### Por qué se eligió

Se eligió porque es una tecnología ligera, rápida y común en arquitecturas de microservicios.

### Ventajas

- Baja latencia.
- Fácil integración con servicios backend.
- Soporte para estructuras de datos en memoria.
- Útil para caché, sesiones o colas simples.

---

## 14. API Gateway

### Herramienta utilizada

**API Gateway**

### Justificación

El API Gateway se utilizó como punto central de entrada para las APIs del sistema. Su función es recibir solicitudes del frontend y redirigirlas hacia los microservicios correspondientes.

### Cómo aporta al proyecto

Permite centralizar rutas como:

- Autenticación.
- Catálogo.
- Suscripciones.
- Reproducción.
- Notificaciones.
- Recomendaciones.

### Por qué se eligió

Se eligió porque en una arquitectura de microservicios es conveniente evitar que el frontend conozca directamente todos los servicios internos.

### Ventajas

- Centralización de tráfico.
- Menor acoplamiento entre frontend y microservicios.
- Mejor organización de rutas.
- Facilita validaciones, autenticación y proxy interno.

---

## 15. Nginx Reverse Proxy

### Herramienta utilizada

**Nginx como reverse proxy**

### Justificación

Nginx se utilizó en la VM APP como proxy inverso para exponer la aplicación al exterior y dirigir tráfico hacia el frontend y el gateway.

### Cómo aporta al proyecto

Permite recibir solicitudes HTTP desde internet y enrutar hacia los contenedores internos definidos en Docker Compose.

### Por qué se eligió

Se eligió porque es una solución ligera, estable y ampliamente usada como proxy HTTP.

### Ventajas

- Alto rendimiento.
- Configuración flexible.
- Exposición controlada del sistema.
- Encapsula los servicios internos detrás de un único endpoint público.

---

## 16. Kubernetes CronJob

### Herramienta utilizada

**CronJob de Kubernetes**

### Justificación

El CronJob se utilizó para ejecutar tareas programadas dentro del clúster. En el proyecto se implementó para la limpieza o marcado de cuentas inactivas.

### Cómo aporta al proyecto

Permite ejecutar de manera periódica un proceso backend sin intervención manual. El CronJob revisa cuentas y aplica la lógica de negocio correspondiente.

### Por qué se eligió

Se eligió porque Kubernetes ofrece soporte nativo para tareas programadas mediante `CronJob`, lo cual evita depender de cron del sistema operativo o procesos manuales.

### Ventajas

- Ejecución programada.
- Integración con Kubernetes.
- Logs consultables con `kubectl logs`.
- Uso de Secrets y variables de entorno.
- Adecuado para tareas de mantenimiento.

### Evidencia esperada

El Job manual debe finalizar en estado `Complete` y mostrar logs como `inactive_accounts_cleanup_completed`.

---

## 17. ConfigMaps y Secrets

### Herramientas utilizadas

**Kubernetes ConfigMaps y Secrets**

### Justificación

ConfigMaps y Secrets se utilizaron para separar configuración del código fuente. Las configuraciones no sensibles se manejan mediante ConfigMaps, mientras que contraseñas, tokens y cadenas sensibles se manejan mediante Secrets.

### Cómo aportan al proyecto

Permiten configurar los servicios sin modificar imágenes Docker ni exponer credenciales en el repositorio.

### Por qué se eligieron

Son mecanismos nativos de Kubernetes para manejar configuración externa.

### Ventajas

- Separación entre código y configuración.
- Mejor seguridad.
- Menor exposición de secretos.
- Facilidad para cambiar variables sin reconstruir imágenes.
- Cumplimiento de buenas prácticas DevOps.

---

## 18. Buckets de Google Cloud Storage

### Herramienta utilizada

**Google Cloud Storage**

### Justificación

Se utilizaron buckets de GCS para almacenamiento de objetos, principalmente contenido multimedia y respaldos.

### Cómo aporta al proyecto

Permite almacenar archivos fuera de los contenedores, evitando depender del sistema de archivos efímero de pods o contenedores.

### Por qué se eligió

Se eligió porque GCS ofrece almacenamiento durable, administrado y escalable.

### Ventajas

- Alta disponibilidad.
- Persistencia independiente del despliegue.
- Integración con IAM.
- Adecuado para multimedia y backups.

---

## 19. ELK Stack

### Herramientas utilizadas

**Elasticsearch, Logstash y Kibana**

### Justificación

El stack ELK se utilizó para observabilidad basada en logs. Su objetivo es recolectar, procesar, almacenar e inspeccionar logs de los servicios del sistema.

### Componentes

- **Elasticsearch:** almacena e indexa logs.
- **Logstash:** recibe, transforma y envía logs.
- **Kibana:** permite consultar y visualizar los logs.

### Cómo aporta al proyecto

ELK permite analizar eventos transaccionales, errores, trazas de servicios y comportamiento del sistema desde una interfaz centralizada.

### Por qué se eligió

Se eligió porque es una solución ampliamente utilizada para centralización y análisis de logs.

### Ventajas

- Búsqueda de logs en tiempo real.
- Visualización en Kibana.
- Diagnóstico de errores.
- Apoyo a auditoría y troubleshooting.
- Centralización de logs del sistema.

---

## 20. Prometheus

### Herramienta utilizada

**Prometheus**

### Justificación

Prometheus se utilizó para recolectar métricas del sistema. Su modelo se basa en scraping, es decir, consulta periódicamente endpoints de métricas para almacenarlas como series temporales.

### Cómo aporta al proyecto

Permite monitorear:

- Estado de pods.
- Servicios.
- Uso de CPU.
- Uso de memoria.
- Estado de exporters.
- Disponibilidad de componentes.

### Por qué se eligió

Se eligió porque es una herramienta estándar en ecosistemas Kubernetes para monitoreo de métricas.

### Ventajas

- Integración directa con Kubernetes.
- Modelo de series temporales.
- Consultas mediante PromQL.
- Base para dashboards en Grafana.
- Detección de disponibilidad mediante métrica `up`.

---

## 21. Grafana

### Herramienta utilizada

**Grafana**

### Justificación

Grafana se utilizó para visualizar métricas recolectadas por Prometheus mediante dashboards. Su propósito es presentar la telemetría del sistema de forma gráfica y comprensible.

### Cómo aporta al proyecto

Grafana permite observar visualmente el estado del clúster, pods, nodos, uso de recursos y métricas operativas.

### Por qué se eligió

Se eligió porque es una herramienta estándar para visualización de métricas y se integra fácilmente con Prometheus.

### Ventajas

- Dashboards visuales.
- Monitoreo de recursos en tiempo real.
- Soporte para múltiples fuentes de datos.
- Útil para defensa técnica y operación.
- Permite evidenciar telemetría viva del sistema.

---

## 22. node_exporter

### Herramienta utilizada

**node_exporter**

### Justificación

node_exporter se utilizó para exponer métricas del sistema operativo en las VMs. Permite que Prometheus pueda recolectar métricas de servidores externos al clúster.

### Cómo aporta al proyecto

Permite monitorear:

- CPU.
- Memoria.
- Disco.
- Red.
- Estado general de la VM.

### Por qué se eligió

Se eligió porque es el exporter estándar de Prometheus para sistemas Linux.

### Ventajas

- Ligero.
- Fácil de instalar.
- Compatible con Prometheus.
- Permite incluir VMs externas en la observabilidad.

---

## 23. Locust

### Herramienta utilizada

**Locust**

### Justificación

Locust se utilizó para realizar pruebas de carga sobre la aplicación. Permite definir escenarios de usuario en Python y simular múltiples usuarios concurrentes accediendo al sistema.

### Cómo aporta al proyecto

Locust permite evaluar el comportamiento del sistema bajo carga, midiendo:

- Número de solicitudes.
- Tiempo promedio de respuesta.
- Percentiles.
- Fallos.
- Throughput.
- Capacidad de respuesta de endpoints.

### Por qué se eligió

Se eligió porque permite crear escenarios realistas mediante código Python y cuenta con una interfaz web sencilla para ejecutar pruebas y capturar resultados.

### Ventajas

- Escenarios programables.
- Interfaz web para pruebas.
- Métricas claras de rendimiento.
- Simulación de usuarios concurrentes.
- Evidencia visual para documentación.

---

## 24. curl

### Herramienta utilizada

**curl**

### Justificación

curl se utilizó para validar endpoints HTTP desde terminal. Es una herramienta simple y efectiva para comprobar disponibilidad de servicios, códigos de respuesta y contenido básico.

### Cómo aporta al proyecto

Permite probar:

- Frontend.
- API Gateway.
- `/docs`.
- `/api/catalog`.
- Endpoints expuestos por la VM APP o GKE.

### Por qué se eligió

Se eligió porque es rápida, está disponible en la mayoría de entornos y permite validar servicios sin abrir un navegador.

### Ventajas

- Validación simple.
- Útil para smoke tests.
- Fácil de documentar.
- Permite detectar errores como 502, 503 o fallos de conexión.

---

## 25. Git

### Herramienta utilizada

**Git**

### Justificación

Git se utilizó para control de versiones del proyecto. Permite administrar cambios en código, infraestructura, manifiestos, documentación y workflows.

### Cómo aporta al proyecto

Permite manejar ramas, commits, pull requests y trazabilidad de modificaciones.

### Por qué se eligió

Se eligió porque es el estándar de facto para control de versiones en proyectos de software.

### Ventajas

- Historial de cambios.
- Trabajo colaborativo.
- Integración con GitHub Actions.
- Control de ramas.
- Auditoría de modificaciones.

---

## 26. GitHub

### Herramienta utilizada

**GitHub**

### Justificación

GitHub se utilizó como plataforma de alojamiento del repositorio, colaboración, pull requests, gestión de ramas y automatización con Actions.

### Cómo aporta al proyecto

Permite centralizar:

- Código fuente.
- Documentación.
- Workflows CI/CD.
- Pull requests.
- Releases mediante tags.
- Secrets para automatización.

### Por qué se eligió

Se eligió porque integra repositorio, revisión de código y automatización en una sola plataforma.

### Ventajas

- Colaboración.
- Trazabilidad.
- CI/CD integrado.
- Gestión segura de secretos.
- Integración con GHCR.

---

## 27. gcloud CLI

### Herramienta utilizada

**Google Cloud CLI**

### Justificación

gcloud CLI se utilizó para administrar y verificar recursos de GCP desde terminal.

### Cómo aporta al proyecto

Permite validar:

- Instancias de Compute Engine.
- Firewalls.
- Service accounts.
- Acceso SSH.
- Recursos de red.
- Configuración del proyecto.

### Por qué se eligió

Se eligió porque es la herramienta oficial de Google Cloud para operar recursos desde línea de comandos.

### Ventajas

- Administración directa de GCP.
- Evidencias reproducibles por comandos.
- Integración con scripts.
- Validación rápida de infraestructura.

---

## 28. kubectl

### Herramienta utilizada

**kubectl**

### Justificación

kubectl se utilizó para administrar el clúster de Kubernetes desde terminal.

### Cómo aporta al proyecto

Permite consultar y administrar:

- Pods.
- Deployments.
- Services.
- Ingress.
- CronJobs.
- Jobs.
- Logs.
- Secrets.
- ConfigMaps.
- Namespaces.

### Por qué se eligió

Se eligió porque es la herramienta oficial para operar Kubernetes.

### Ventajas

- Control directo del clúster.
- Evidencias claras mediante comandos.
- Gestión declarativa con YAML.
- Consulta de logs y estados.
- Validación de despliegues.

---

## 29. GitHub Secrets

### Herramienta utilizada

**GitHub Secrets**

### Justificación

GitHub Secrets se utilizó para almacenar credenciales y variables sensibles utilizadas por los workflows de GitHub Actions.

### Cómo aporta al proyecto

Permite pasar valores como:

- DB_PASSWORD.
- JWT_SECRET.
- GHCR_TOKEN.
- Llaves SSH.
- URLs de base de datos.
- Configuración sensible de despliegue.

### Por qué se eligió

Se eligió porque evita guardar secretos reales en el repositorio.

### Ventajas

- Mayor seguridad.
- Integración directa con CI/CD.
- Reducción de exposición accidental.
- Permite separar configuración sensible del código fuente.

---

## 30. Service Accounts e IAM

### Herramientas utilizadas

**Google Service Accounts e IAM**

### Justificación

Las service accounts e IAM se utilizaron para controlar permisos de recursos en GCP. Esta práctica permite aplicar el principio de mínimo privilegio.

### Cómo aportan al proyecto

Permiten que la VM APP tenga permisos específicos sobre recursos como buckets o métricas, sin usar credenciales personales.

### Por qué se eligieron

Se eligieron porque son mecanismos nativos de GCP para identidad y autorización.

### Ventajas

- Control granular de permisos.
- Seguridad operativa.
- Separación entre usuario humano y servicios.
- Integración con Terraform.

---

## 31. Justificación de la separación VM APP, GKE y VM BD

### Decisión arquitectónica

Se decidió separar la aplicación en tres bloques principales:

1. **VM APP:** despliegue tradicional con Docker Compose.
2. **GKE:** despliegue Kubernetes cloud-native.
3. **VM BD:** persistencia externa con PostgreSQL.

### Justificación

Esta separación permite demostrar distintos enfoques de despliegue y fortalece el aislamiento entre capas. La aplicación puede correr en VM APP o GKE, pero ambas se conectan a una base externa común.

### Ventajas

- Mayor claridad arquitectónica.
- Separación de responsabilidades.
- Evita bases internas en Kubernetes.
- Facilita demostrar operación híbrida.
- Permite validar conectividad entre capas.

---

## 32. Justificación de la observabilidad

### Herramientas involucradas

- ELK para logs.
- Prometheus para métricas.
- Grafana para dashboards.
- node_exporter para métricas de VMs.

### Justificación

La observabilidad permite conocer el comportamiento del sistema en ejecución. No basta con que la aplicación funcione; también es necesario poder diagnosticar errores, revisar métricas, detectar fallos y validar el estado de los componentes.

### Ventajas

- Diagnóstico rápido.
- Evidencia de telemetría viva.
- Análisis de errores.
- Monitoreo de servicios.
- Soporte para operación y mantenimiento.

---

## 33. Justificación de pruebas de carga

### Herramienta principal

**Locust**

### Justificación

Las pruebas de carga permiten validar cómo responde el sistema ante múltiples usuarios concurrentes. Locust permite simular flujos reales y medir tiempos de respuesta, fallos y rendimiento general.

### Importancia en el proyecto

La plataforma Quetxal TV puede recibir múltiples consultas de catálogo, reproducción, autenticación y suscripción. Por ello, es necesario validar que el sistema pueda responder bajo carga.

### Ventajas

- Medición objetiva.
- Resultados visuales.
- Identificación de cuellos de botella.
- Evidencia para documentación técnica.

---

## 34. Resumen de herramientas y propósito

| Herramienta | Propósito en el proyecto |
|---|---|
| GCP | Plataforma cloud principal |
| Terraform | Aprovisionamiento declarativo de infraestructura |
| Ansible | Configuración automatizada de VMs |
| GitHub Actions | CI/CD |
| GHCR | Registro de imágenes Docker |
| Docker | Contenerización de servicios |
| Docker Compose | Despliegue multi-contenedor en VM APP |
| Kubernetes | Orquestación de contenedores |
| GKE | Kubernetes administrado en GCP |
| Ingress | Exposición HTTP/HTTPS del clúster |
| PostgreSQL | Persistencia relacional externa |
| Redis | Caché o almacenamiento temporal |
| Nginx | Reverse proxy en VM APP |
| ELK | Centralización y análisis de logs |
| Prometheus | Recolección de métricas |
| Grafana | Visualización de métricas |
| node_exporter | Métricas de VMs |
| Locust | Pruebas de carga |
| curl | Validación de endpoints |
| Git | Control de versiones |
| GitHub | Repositorio, PRs y automatización |
| gcloud CLI | Administración de GCP |
| kubectl | Administración de Kubernetes |
| GitHub Secrets | Manejo seguro de secretos |
| IAM / Service Accounts | Control de permisos |

---

## 35. Conclusión

Las herramientas utilizadas en el proyecto fueron seleccionadas para cumplir con los objetivos de despliegue, automatización, operación y validación de una arquitectura moderna. Terraform permitió crear infraestructura de forma declarativa; Ansible automatizó la configuración de las VMs; GitHub Actions gestionó el flujo CI/CD; Docker y Docker Compose facilitaron el despliegue en VM APP; Kubernetes y GKE permitieron la operación cloud-native; PostgreSQL externo separó la capa de datos; y las herramientas de observabilidad y pruebas permitieron validar el comportamiento del sistema en ejecución.

En conjunto, estas herramientas demuestran una solución alineada con prácticas actuales de DevOps, infraestructura como código, automatización, seguridad, monitoreo y pruebas de rendimiento.
