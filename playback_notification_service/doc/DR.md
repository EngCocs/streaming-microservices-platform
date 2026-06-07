# Documento de Requerimientos
## Playback & Notification Service

### 1. Introducción

Este documento presenta los requerimientos funcionales, los objetos de base de datos obligatorios y las condiciones de integración del servicio **Playback & Notification Service**. Los requerimientos se organizan por módulo para facilitar su lectura, trazabilidad e implementación.

---

### 2. Requerimientos funcionales

#### 2.1 Historial y progreso de reproducción

##### Playback Service

**RF-PB-01 - Guardar progreso de reproducción**  
**Prioridad:** Alta  
El sistema debe registrar el progreso de visualización de un perfil sobre un contenido, almacenando el identificador del contenido, el tipo (película o serie) y el minuto exacto donde se detuvo la reproducción.

**RF-PB-02 - Almacenar temporada, capítulo y minuto para series**  
**Prioridad:** Alta  
Para contenido de tipo serie, el sistema debe almacenar adicionalmente el número de temporada y el número de capítulo correspondiente al punto donde el usuario detuvo la reproducción.

**RF-PB-03 - Reanudar reproducción desde el último punto**  
**Prioridad:** Alta  
El sistema debe permitir consultar el punto de reanudación de un contenido para un perfil específico, devolviendo la temporada, capítulo y minuto exacto para permitir la reanudación inmediata sin intervención manual del usuario.

**RF-PB-04 - Consultar historial de reproducción reciente**  
**Prioridad:** Alta  
El sistema debe exponer una consulta que retorne los contenidos vistos recientemente por un perfil, ordenados por fecha de última actividad descendente, incluyendo el progreso almacenado de cada uno.

**RF-PB-05 - Aislar historial por perfil**  
**Prioridad:** Alta  
El historial de reproducción y el progreso de visualización deben mantenerse de forma independiente por perfil dentro de una misma cuenta, sin que los datos de un perfil afecten los de otro.

**RF-PB-06 - Eliminar un ítem del historial**  
**Prioridad:** Media  
El sistema debe permitir que un perfil elimine un contenido específico de su historial de reproducción, borrando el progreso almacenado asociado a ese contenido.

**RF-PB-07 - Actualizar progreso si ya existe un registro previo**  
**Prioridad:** Alta  
Si ya existe un registro de progreso para el par (perfil, contenido), el sistema debe actualizarlo con los nuevos valores en lugar de crear un registro duplicado. Este comportamiento debe implementarse mediante un procedimiento almacenado.

#### 2.2 Notificaciones por correo electrónico

##### Notification Service

**RF-NT-01 - Enviar correo de confirmación de registro**  
**Prioridad:** Alta  
El sistema debe enviar automáticamente un correo electrónico de bienvenida y confirmación al correo del usuario cuando este complete exitosamente el proceso de registro de una nueva cuenta.

**RF-NT-02 - Enviar recibo de compra de suscripción**  
**Prioridad:** Alta  
El sistema debe enviar automáticamente un correo de confirmación de compra cuando un usuario suscriba o modifique un plan, incluyendo el detalle del plan adquirido y la fecha de la transacción.

**RF-NT-03 - Enviar alerta de nuevo contenido publicado**  
**Prioridad:** Media  
El sistema debe ser capaz de enviar notificaciones por correo a los usuarios registrados cuando se publique nuevo contenido en el catálogo, de acuerdo a los eventos que reciba del resto del sistema.

**RF-NT-04 - Registrar log de notificaciones enviadas**  
**Prioridad:** Media  
El sistema debe mantener un registro de cada notificación enviada, incluyendo el tipo de correo, el destinatario, la fecha de envío y el estado del resultado (enviado o fallido).

**RF-NT-05 - Disparar notificación desde eventos de base de datos**  
**Prioridad:** Alta  
El sistema debe utilizar triggers de base de datos para insertar eventos en una tabla de notificaciones pendientes cuando ocurran acciones relevantes (registro o compra). El servicio de notificaciones debe consumir dichos eventos para procesar y enviar el correo correspondiente.

**RF-NT-06 - Consultar historial de notificaciones**  
**Prioridad:** Baja  
El sistema debe exponer un método gRPC que permita consultar el log de notificaciones enviadas, filtrable por usuario o tipo de notificación, para fines de auditoría y diagnóstico.

---

### 3. Objetos de base de datos obligatorios

#### 3.1 Programación BD

**RF-BD-01 - Procedimiento almacenado: guardar o actualizar progreso**  
**Prioridad:** Alta  
Debe existir un procedimiento almacenado que encapsule la lógica de insertar un nuevo registro de progreso o actualizar el existente para el par (perfil_id, contenido_id), garantizando la integridad transaccional de la operación.

**RF-BD-02 - Vista: continuar viendo**  
**Prioridad:** Alta  
Debe existir una vista de base de datos que consolide los contenidos con reproducción incompleta por perfil, ordenados por última actividad, para simplificar la consulta del historial reciente sin lógica adicional en la aplicación.

**RF-BD-03 - Trigger: registrar evento de notificación al hacer registro o compra**  
**Prioridad:** Alta  
Debe existir un trigger de base de datos que se active automáticamente tras la inserción de un registro de usuario nuevo o de una suscripción confirmada, insertando el evento correspondiente en la tabla de notificaciones pendientes para ser procesado por el Notification Service.

---

### 4. Integración con el sistema

#### 4.1 Gateway / gRPC

**RF-IN-01 - Exponer funcionalidades únicamente a través de gRPC**  
**Prioridad:** Alta  
Todos los métodos del servicio deben estar definidos en archivos .proto y expuestos mediante un servidor gRPC. Ningún cliente externo puede acceder directamente al servicio; toda comunicación debe pasar por el API Gateway.

**RF-IN-02 - Validar identidad del perfil en cada operación de playback**  
**Prioridad:** Alta  
El servicio debe recibir el identificador del perfil activo desde el contexto de la sesión propagado por el API Gateway mediante JWT, y utilizarlo para aislar todas las operaciones de historial y progreso.
