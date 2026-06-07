# Requerimientos No Funcionales
## Playback & Notification Service

### 1. Introducción

Este documento consolida los requerimientos no funcionales del **Playback & Notification Service**. Cada requerimiento incluye una métrica cuantitativa o criterio verificable para facilitar su validación durante el desarrollo y la evaluación del proyecto.

---

### 2. Rendimiento

**RNF-PE-01 - Latencia de guardado de progreso**  
**Métrica:** `< 300 ms p95`  
El método `SaveProgress` debe completarse en menos de 300 ms bajo condiciones normales de carga, incluyendo la ejecución del procedimiento almacenado en la base de datos.

**RNF-PE-02 - Latencia de consulta del historial reciente**  
**Métrica:** `< 500 ms p95`  
La consulta `GetRecentPlayback` sobre la vista de base de datos debe retornar resultados en menos de 500 ms para un perfil con hasta 100 registros de historial.

**RNF-PE-03 - Tiempo de envío de correo electrónico**  
**Métrica:** `< 2 s procesamiento interno`  
El procesamiento interno del evento de notificación y el despacho al proveedor de correo debe completarse en menos de 2 segundos desde que el `Notification Service` recibe el evento. El tiempo de entrega final depende del proveedor externo.

---

### 3. Disponibilidad y confiabilidad

**RNF-RE-01 - Disponibilidad del servicio en producción**  
**Métrica:** `≥ 99% uptime`  
El servicio desplegado en Google Cloud Platform debe mantener una disponibilidad mínima del 99% durante el período de evaluación del proyecto, asegurada mediante las políticas de reinicio configuradas en `docker-compose.cloud.yml`.

**RNF-RE-02 - Tolerancia a fallos en el envío de correos**  
**Métrica:** `0 errores no controlados`  
Si el envío de un correo falla por error del proveedor externo, el sistema debe registrar el evento con estado "fallido" en el log de notificaciones sin interrumpir el flujo principal del negocio ni lanzar una excepción no controlada.

**RNF-RE-03 - Integridad del progreso almacenado**  
**Métrica:** `ACID en transacciones`  
El procedimiento almacenado de guardado de progreso debe garantizar atomicidad: o se completa la operación completa (inserción o actualización) o no se persiste ningún cambio, evitando registros en estado inconsistente.

---

### 4. Seguridad

**RNF-SE-01 - Aislamiento de datos por perfil mediante JWT**  
**Métrica:** `0 accesos sin JWT válido`  
El servicio debe extraer el identificador del perfil activo exclusivamente del token JWT propagado por el API Gateway. Ninguna operación de lectura o escritura de historial debe aceptar un `perfil_id` arbitrario sin validación de identidad previa.

**RNF-SE-02 - Protección de credenciales sensibles**  
**Métrica:** `0 credenciales en el repo`  
Todas las credenciales del servicio (host y contraseña de BD, credenciales SMTP, puertos) deben gestionarse exclusivamente mediante variables de entorno definidas en archivos `.env`. El archivo `.env` real no debe subirse al repositorio bajo ninguna circunstancia.

**RNF-SE-03 - Comunicación interna exclusivamente por canal gRPC**  
**Métrica:** `Sin puertos HTTP públicos`  
El servicio no debe exponer ningún puerto HTTP público. Toda comunicación debe realizarse a través del canal gRPC interno, accesible únicamente desde la red interna de contenedores definida en Docker Compose.

---

### 5. Mantenibilidad y calidad de código

**RNF-MN-01 - Aplicación de principios SOLID**  
**Métrica:** `Principios SOLID aplicados`  
El código del servicio debe aplicar los principios SOLID: responsabilidad única por clase o módulo, interfaces segregadas para los repositorios de playback y notificación, e inversión de dependencias para facilitar pruebas unitarias y cambios futuros.

**RNF-MN-02 - Gestión de cambios mediante Pull Request**  
**Métrica:** `100% cambios por PR`  
Todo cambio en el código del servicio debe integrarse a la rama `develop` exclusivamente mediante Pull Request aprobado por al menos un integrante del equipo. Los commits directos a `main` o `develop` están prohibidos.

**RNF-MN-03 - Documentación técnica completa del servicio**  
**Métrica:** `100% entregables documentados`  
Cada componente del servicio (casos de uso, ER, diagrama de secuencia, contratos `.proto`, Dockerfile y evidencia de pruebas) debe estar documentado en el documento técnico en formato Markdown. Los elementos no documentados no serán tomados en cuenta en la calificación.

---

### 6. Portabilidad y despliegue

**RNF-PO-01 - Contenerización del servicio y su base de datos**  
**Métrica:** `Dockerfile por componente`  
El Playback & Notification Service y su base de datos deben contar cada uno con su propio Dockerfile. El servicio debe poder inicializarse en cualquier entorno compatible con Docker sin configuración manual adicional fuera de las variables de entorno.

**RNF-PO-02 - Soporte para dos entornos diferenciados**  
**Métrica:** `2 entornos configurados`  
El servicio debe estar configurado tanto en `docker-compose.local.yml` (entorno de desarrollo local) como en `docker-compose.cloud.yml` (entorno de producción en GCP), con variables de entorno, volúmenes y políticas de reinicio apropiadas para cada entorno.
