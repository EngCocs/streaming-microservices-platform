# CUN-04: Playback & Notification Service
## Descripciones Textuales de Casos de Uso
**Módulo:** Historial de Reproducción y Sistema de Notificaciones  
**Responsable:** Integrante 4 — Rastreador  
**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026

---

## Tabla de Contenidos

- [Diagramas de Casos de Uso](#diagramas-de-casos-de-uso)
  - [Diagrama 1 — Historial de Reproducción](#diagrama-1--historial-de-reproducción)
  - [Diagrama 2 — Sistema de Notificaciones](#diagrama-2--sistema-de-notificaciones)
- [NIVEL 3 — Sub-procesos de Negocio](#nivel-3--sub-procesos-de-negocio)
  - [L3-1 — Gestionar Historial de Reproducción](#l3-1--gestionar-historial-de-reproducción)
  - [L3-2 — Gestionar Notificaciones por Correo](#l3-2--gestionar-notificaciones-por-correo)
- [NIVEL 4 — Casos de Uso del Negocio](#nivel-4--casos-de-uso-del-negocio)
  - [CU-PB-01 — Guardar Progreso de Reproducción](#cu-pb-01--guardar-progreso-de-reproducción)
  - [CU-PB-02 — Reanudar Reproducción](#cu-pb-02--reanudar-reproducción)
  - [CU-PB-03 — Consultar Historial Reciente](#cu-pb-03--consultar-historial-reciente)
  - [CU-PB-04 — Eliminar Ítem del Historial](#cu-pb-04--eliminar-ítem-del-historial)
  - [CU-NT-01 — Enviar Correo de Confirmación de Registro](#cu-nt-01--enviar-correo-de-confirmación-de-registro)
  - [CU-NT-02 — Enviar Recibo de Compra](#cu-nt-02--enviar-recibo-de-compra)
  - [CU-NT-03 — Notificar Nuevo Contenido Publicado](#cu-nt-03--notificar-nuevo-contenido-publicado)
  - [CU-NT-04 — Consultar Log de Notificaciones](#cu-nt-04--consultar-log-de-notificaciones)
  - [CU-NT-05 — Enviar Correo de Cancelación de Suscripción](#cu-nt-05--enviar-correo-de-cancelación-de-suscripción)

---

<style>
body { font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color: #333; line-height: 1.6; }
.caso-uso-table { width: 100%; border-collapse: separate; border-spacing: 0; margin-bottom: 40px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; border: 1px solid #e0e0e0; }
.caso-uso-table th, .caso-uso-table td { padding: 15px; border-bottom: 1px solid #e0e0e0; border-right: 1px solid #e0e0e0; text-align: left; vertical-align: top; }
.caso-uso-table tr:last-child td { border-bottom: none; }
.caso-uso-table tr td:last-child, .caso-uso-table tr th:last-child { border-right: none; }
.header-azul { background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; text-align: center; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 18px !important; }
.label-gris { background-color: #e2e8f0; font-weight: 600; width: 20%; color: #2d3748; }
.header-secuencia { background-color: #e9ecef; font-weight: 600; text-align: center; color: #495057; }
.celda-numero { text-align: center; width: 5%; font-weight: bold; color: #6c757d; }
.celda-accion { width: 37%; }
.celda-reaccion { width: 38%; }
</style>

---

## Diagramas de Casos de Uso

### Diagrama 1 — Historial de Reproducción

![Diagrama 1 - Historial de Reproducción](CUN_HistorialReproducciones.png)

---

### Diagrama 2 — Sistema de Notificaciones

![Diagrama 2 - Sistema de Notificaciones](CUN_SistemaNotificaciones.png)

---

## NIVEL 3 — Sub-procesos de Negocio

---

## [L3-1] Gestionar Historial de Reproducción

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-1</th>
    <th class="header-azul" colspan="3">Gestionar Historial de Reproducción</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV registra, mantiene y expone el historial de reproducción de cada perfil de usuario de forma aislada e independiente. Abarca el guardado del progreso al pausar o cerrar contenido, la reanudación desde el último punto exacto, la consulta del historial reciente y la eliminación de ítems. Para series almacena temporada, capítulo y minuto exacto. La lógica de persistencia se delega en un procedimiento almacenado que garantiza atomicidad, y la consulta del historial se simplifica mediante una vista de base de datos.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Perfil</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa y ha seleccionado un perfil. El JWT propagado por el API Gateway contiene el profile_id válido. El contenido a reproducir existe en el catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El progreso del perfil queda registrado o actualizado en la base de datos del servicio. La vista "continuar viendo" refleja el estado más reciente. Los datos de historial de un perfil no afectan los de otros perfiles de la misma cuenta.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario / Perfil inicia la reproducción de un contenido desde el catálogo.</td>
    <td>La operación consulta mediante GetResumePoint si existe un progreso previo para ese par (profile_id, content_id) y retorna el punto de reanudación al reproductor.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El Usuario / Perfil pausa o cierra el reproductor en un punto determinado.</td>
    <td>La operación invoca SaveProgress, que llama al procedimiento almacenado sp_save_progress para insertar o actualizar el progreso con temporada, capítulo y minuto exacto según corresponda.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El Usuario / Perfil accede a la sección "Seguir viendo" del inicio.</td>
    <td>La operación ejecuta GetRecentPlayback sobre la vista v_continue_watching y retorna los contenidos con progreso incompleto, ordenados por última actividad descendente.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>El Usuario / Perfil elimina un título de su historial.</td>
    <td>La operación ejecuta ClearHistoryItem y elimina el registro de playback_history para ese par (profile_id, content_id). El ítem desaparece de la vista.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El JWT no contiene un profile_id válido o la sesión expiró.</td>
    <td>La operación rechaza la solicitud con error de autenticación. El API Gateway intercepta y redirige al login.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El procedimiento almacenado falla por error de base de datos al guardar el progreso.</td>
    <td>La operación revierte la transacción y retorna error al cliente sin dejar registros en estado inconsistente. El reproductor puede reintentar en el siguiente evento de pausa.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">SaveProgress debe completarse en menos de 300 ms (p95). GetRecentPlayback sobre la vista debe retornar en menos de 500 ms para hasta 100 registros por perfil.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se ejecuta en cada sesión de reproducción activa de cualquier perfil registrado en la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica — Es una de las funcionalidades core de la plataforma de streaming. Sin ella, la experiencia de usuario queda incompleta.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Este sub-proceso se descompone en CU-PB-01 (Guardar Progreso), CU-PB-02 (Reanudar Reproducción), CU-PB-03 (Consultar Historial Reciente) y CU-PB-04 (Eliminar Ítem del Historial). Utiliza el procedimiento almacenado sp_save_progress (RF-BD-01) y la vista v_continue_watching (RF-BD-02).</td>
  </tr>
</table>

---

## [L3-2] Gestionar Notificaciones por Correo

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-2</th>
    <th class="header-azul" colspan="3">Gestionar Notificaciones por Correo</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV gestiona el envío automático de correos electrónicos como respuesta a eventos del sistema: confirmación de registro de cuenta, recibo de compra de suscripción y alerta de nuevo contenido publicado. La comunicación entre servicios se realiza vía gRPC. Un trigger de base de datos registra automáticamente los eventos de registro y compra en una tabla de notificaciones pendientes, que el Notification Service procesa para enviar el correo y registrar el resultado en el log de auditoría.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Sistema (Auth Service / Subscription Service / Catalog Service) · Usuario / Perfil (como destinatario indirecto)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El servicio de notificaciones está en ejecución y conectado al proveedor de correo (SMTP/SendGrid). El evento de origen (registro, compra o publicación) ha sido completado exitosamente por el microservicio correspondiente.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El correo es enviado al destinatario y el resultado queda registrado en notification_log con estado "sent" o "failed". El trigger ha registrado el evento en notification_events para trazabilidad de auditoría.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Auth Service completa el registro de un nuevo usuario y llama al método gRPC SendRegistrationEmail con el user_id, email y nombre.</td>
    <td>La operación recibe la llamada gRPC e inserta un registro en incoming_events con event_type="registro".</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El trigger trg_queue_notification se activa automáticamente (AFTER INSERT ON incoming_events) e inserta el evento en notification_events con estado "pending".</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Notification Service procesa el evento pendiente, construye el correo correspondiente (bienvenida, recibo o alerta) y lo despacha al proveedor externo.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>La operación actualiza el estado del evento en notification_events a "sent" o "failed" y registra el resultado en notification_log con tipo, destinatario, fecha y estado.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El proveedor de correo externo retorna error al intentar enviar.</td>
    <td>La operación registra el evento como "failed" en notification_log sin interrumpir el flujo principal del negocio. No se lanza excepción no controlada.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>La llamada gRPC llega con datos incompletos (email vacío o user_id inválido).</td>
    <td>La operación rechaza el evento con error gRPC INVALID_ARGUMENT y no inserta ningún registro en incoming_events.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El procesamiento interno del evento y el despacho al proveedor deben completarse en menos de 2 segundos desde que el servicio recibe la llamada gRPC.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta cada vez que un usuario se registra, realiza una compra o cuando el equipo publica nuevo contenido en el catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Impacta directamente en la confianza del usuario y en la experiencia post-compra.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Este sub-proceso se descompone en CU-NT-01 (Correo de Registro), CU-NT-02 (Recibo de Compra), CU-NT-03 (Notificar Nuevo Contenido) y CU-NT-04 (Consultar Log). Utiliza el trigger trg_queue_notification (RF-BD-03). El trigger registra el evento pero nunca envía el correo directamente.</td>
  </tr>
</table>

---

## NIVEL 4 — Casos de Uso del Negocio

---

## [CU-PB-01] Guardar Progreso de Reproducción

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-PB-01</th>
    <th class="header-azul" colspan="3">Guardar Progreso de Reproducción</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Registra el punto exacto donde el perfil detuvo la reproducción de un contenido. Para películas almacena el minuto. Para series almacena temporada, capítulo y minuto. Si ya existe un registro previo para ese par (profile_id, content_id), lo actualiza en lugar de duplicarlo. La operación se delega en el procedimiento almacenado sp_save_progress para garantizar atomicidad transaccional.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Perfil</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El perfil tiene sesión activa. El JWT propagado por el API Gateway contiene un profile_id válido. El contenido identificado por content_id existe en el catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El registro de progreso queda persistido o actualizado en playback_history. El contenido aparece en la vista v_continue_watching del perfil con el nuevo punto de avance.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario / Perfil pausa o cierra el reproductor mientras ve un contenido.</td>
    <td>El frontend captura el evento y envía la solicitud al API Gateway con profile_id, content_id, content_type, minute_stopped y, si es serie, season y episode.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway valida el JWT y redirige la llamada al método gRPC SaveProgress del Playback Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio invoca sp_save_progress(profile_id, content_id, content_type, minute_stopped, season, episode). El procedimiento verifica si existe registro previo: si existe lo actualiza, si no lo inserta. Confirma la transacción.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio retorna confirmación de éxito al API Gateway, que responde al frontend.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El JWT es inválido o ha expirado.</td>
    <td>El API Gateway rechaza la solicitud con HTTP 401. El progreso no se guarda.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El procedimiento almacenado falla por error en la base de datos.</td>
    <td>La transacción se revierte completamente. El servicio retorna error gRPC INTERNAL. No quedan registros en estado inconsistente.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación completa (incluyendo ejecución del SP) debe completarse en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Muy alta. Se ejecuta cada vez que cualquier perfil pausa o cierra el reproductor.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Caso de uso base del sub-proceso L3-1. Incluye el objeto de BD sp_save_progress (RF-BD-01, RF-PB-07). La lógica de upsert no debe duplicarse en el código TypeScript; debe residir completamente en el procedimiento almacenado.</td>
  </tr>
</table>

---

## [CU-PB-02] Reanudar Reproducción

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-PB-02</th>
    <th class="header-azul" colspan="3">Reanudar Reproducción</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Consulta el punto exacto donde el perfil detuvo la reproducción de un contenido específico para permitir que el reproductor arranque desde ahí automáticamente, sin intervención manual del usuario. Para series retorna temporada, capítulo y minuto. Para películas retorna solo el minuto.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Perfil</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El perfil tiene sesión activa con JWT válido. Existe al menos un registro de progreso previo en playback_history para ese par (profile_id, content_id).</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El reproductor inicia desde el punto exacto retornado por el servicio. No se modifica ningún dato en la base de datos durante esta operación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario / Perfil selecciona un contenido desde la sección "Seguir viendo" o desde el detalle del contenido.</td>
    <td>El frontend envía la solicitud al API Gateway con profile_id y content_id para consultar el punto de reanudación.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway valida el JWT y redirige al método gRPC GetResumePoint del Playback Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio consulta playback_history filtrando por profile_id y content_id, y retorna season, episode y minute_stopped.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El frontend recibe el punto de reanudación e inicia el reproductor desde ese exacto momento.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>No existe registro de progreso previo para ese par (profile_id, content_id).</td>
    <td>El servicio retorna minute_stopped = 0. El reproductor inicia desde el principio del contenido.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta debe retornar resultado en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se ejecuta cada vez que un perfil abre un contenido que había iniciado previamente.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica — Es la funcionalidad de reanudación que define la experiencia de streaming del usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Este caso de uso es de solo lectura. Se relaciona con RF-PB-03 y RF-PB-05. El aislamiento por perfil garantiza que el punto de reanudación de un perfil no se mezcle con el de otro perfil de la misma cuenta.</td>
  </tr>
</table>

---

## [CU-PB-03] Consultar Historial Reciente

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-PB-03</th>
    <th class="header-azul" colspan="3">Consultar Historial Reciente</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Retorna la lista de contenidos reproducidos recientemente por el perfil activo, ordenados por fecha de última actividad descendente. La consulta se ejecuta sobre la vista v_continue_watching para simplificar el armado de la sección "Seguir viendo" sin lógica compleja en la capa de aplicación.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Perfil</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El perfil tiene sesión activa con JWT válido. Existe al menos un registro en playback_history para el profile_id activo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El frontend recibe la lista de contenidos con su progreso para mostrar la sección "Seguir viendo". No se modifica ningún dato durante esta operación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario / Perfil accede a la pantalla de inicio o a la sección de historial.</td>
    <td>El frontend solicita al API Gateway el historial reciente del perfil activo.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway valida el JWT, extrae el profile_id y redirige al método gRPC GetRecentPlayback.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio ejecuta SELECT sobre la vista v_continue_watching filtrando por profile_id, limitando a los últimos 20 registros ordenados por updated_at DESC.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio retorna la lista con content_id, content_type, season, episode, minute_stopped y updated_at de cada ítem. El frontend renderiza la sección "Seguir viendo".</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El perfil no tiene ningún registro en el historial.</td>
    <td>El servicio retorna una lista vacía. El frontend muestra el estado vacío de la sección "Seguir viendo" sin error.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta sobre la vista debe retornar en menos de 500 ms para hasta 100 registros por perfil (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se ejecuta en cada carga de la pantalla de inicio del perfil.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Incluye el objeto de BD v_continue_watching (RF-BD-02). La vista encapsula el ORDER BY y el filtro de progreso incompleto, evitando duplicar esa lógica en el código TypeScript. Relacionado con RF-PB-04 y RF-PB-05.</td>
  </tr>
</table>

---

## [CU-PB-04] Eliminar Ítem del Historial

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-PB-04</th>
    <th class="header-azul" colspan="3">Eliminar Ítem del Historial</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al perfil activo eliminar un contenido específico de su historial de reproducción. El progreso guardado para ese contenido es borrado permanentemente y el ítem deja de aparecer en la vista "Seguir viendo".</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Perfil</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El perfil tiene sesión activa con JWT válido. El ítem a eliminar existe en playback_history para ese profile_id.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El registro es eliminado de playback_history. El ítem desaparece de la vista v_continue_watching. Si el usuario vuelve a reproducir ese contenido, arrancará desde el principio.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario / Perfil selecciona la opción "Eliminar del historial" sobre un ítem en la sección "Seguir viendo".</td>
    <td>El frontend envía la solicitud al API Gateway con profile_id y content_id.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway valida el JWT y redirige al método gRPC ClearHistoryItem del Playback Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio ejecuta DELETE en playback_history WHERE profile_id = ? AND content_id = ?. Retorna confirmación. El frontend remueve el ítem de la vista sin necesidad de recargar.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El ítem ya no existe en playback_history al momento del DELETE (eliminación doble).</td>
    <td>El servicio retorna éxito igualmente (operación idempotente). El frontend no muestra error al usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El DELETE debe completarse en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Acción manual y ocasional del usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-PB-06. Esta operación no requiere objeto de BD adicional — es un DELETE directo. El aislamiento por profile_id garantiza que un perfil no pueda eliminar registros de otro perfil de la misma cuenta.</td>
  </tr>
</table>

---

## [CU-NT-01] Enviar Correo de Confirmación de Registro

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-NT-01</th>
    <th class="header-azul" colspan="3">Enviar Correo de Confirmación de Registro</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Envía automáticamente un correo de bienvenida al usuario recién registrado en la plataforma. Este caso de uso no es iniciado por el usuario directamente, sino por el Auth Service mediante una llamada gRPC tras completar el registro exitosamente. El trigger de base de datos registra el evento de auditoría en la tabla de notificaciones pendientes.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Sistema — Auth Service (actor iniciador) · Usuario / Perfil (destinatario del correo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Auth Service ha completado el registro del usuario exitosamente. El Notification Service está activo y conectado al proveedor de correo. El email del usuario es válido y está disponible en el evento.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El correo de bienvenida es enviado al email del usuario. El evento queda registrado en notification_events (por el trigger) y el resultado del envío en notification_log con estado "sent" o "failed".</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="6" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Auth Service completa el registro de un nuevo usuario y llama al método gRPC SendRegistrationEmail(user_id, email, name).</td>
    <td>El Notification Service recibe la llamada e inserta un registro en incoming_events con event_type="registro", user_id y email.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El trigger trg_queue_notification se activa automáticamente (AFTER INSERT ON incoming_events) e inserta el evento en notification_events con status="pending".</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Notification Service detecta el evento pendiente, construye el correo de bienvenida con el nombre y email del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio despacha el correo al proveedor externo (SMTP/SendGrid).</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El servicio actualiza notification_events a status="sent" y registra en notification_log con event_type, email, timestamp y estado del resultado.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El proveedor de correo retorna error al enviar.</td>
    <td>El servicio registra el evento con status="failed" en notification_log. No se interrumpe el flujo de registro del usuario ni se lanza excepción no controlada.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>La llamada gRPC llega con email vacío o inválido.</td>
    <td>El servicio rechaza con error gRPC INVALID_ARGUMENT. No se inserta ningún evento en incoming_events.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El procesamiento interno (recepción gRPC, inserción en BD, despacho al proveedor) debe completarse en menos de 2 segundos.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta una vez por cada nuevo usuario registrado en la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Genera confianza en el usuario recién incorporado.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Incluye el trigger trg_queue_notification (RF-BD-03). El trigger no envía el correo; solo registra el evento. El envío lo realiza el código TypeScript. Relacionado con RF-NT-01 y RF-NT-05. Coordinación requerida con Integrante 1 (Auth Service) para la llamada gRPC.</td>
  </tr>
</table>

---

## [CU-NT-02] Enviar Recibo de Compra

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-NT-02</th>
    <th class="header-azul" colspan="3">Enviar Recibo de Compra</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Envía automáticamente un correo de confirmación de compra al usuario cuando este suscribe o modifica un plan. Es iniciado por el Subscription Service mediante llamada gRPC tras confirmar la transacción. El correo incluye el plan adquirido, el precio y la fecha de la transacción.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Sistema — Subscription Service (actor iniciador) · Usuario / Perfil (destinatario del correo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Subscription Service ha confirmado exitosamente la suscripción o cambio de plan. El email del usuario y el detalle del plan están disponibles en el evento.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El recibo de compra es enviado al email del usuario. El resultado queda registrado en notification_log.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Subscription Service confirma la suscripción y llama a SendReceiptEmail(user_id, email, plan_name, amount, currency, date).</td>
    <td>El Notification Service inserta en incoming_events con event_type="compra" y el payload del plan.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El trigger trg_queue_notification inserta el evento en notification_events con status="pending".</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio construye el correo de recibo con el nombre del plan, monto, moneda y fecha de la transacción, y lo despacha al proveedor.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio actualiza el estado a "sent" y registra en notification_log.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El proveedor de correo falla al enviar el recibo.</td>
    <td>El evento se registra como "failed" en notification_log. La suscripción ya está confirmada en el Subscription Service; el fallo del correo no la revierte.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El procesamiento interno debe completarse en menos de 2 segundos.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta cada vez que un usuario suscribe o cambia de plan.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Genera confianza post-compra y sirve como comprobante para el usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Incluye el trigger trg_queue_notification (RF-BD-03). Relacionado con RF-NT-02 y RF-NT-05. Coordinación requerida con Integrante 3 (Subscription Service) para la llamada gRPC tras confirmar compra.</td>
  </tr>
</table>

---

## [CU-NT-03] Notificar Nuevo Contenido Publicado

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-NT-03</th>
    <th class="header-azul" colspan="3">Notificar Nuevo Contenido Publicado</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Envía una alerta por correo a los usuarios registrados cuando el Catalog Service publica contenido nuevo en la plataforma. Es iniciado por el Catalog Service mediante llamada gRPC al método NotifyNewContent.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Sistema — Catalog Service (actor iniciador) · Usuario / Perfil (destinatario de la alerta)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Catalog Service ha publicado contenido nuevo. El Notification Service está activo. Existen usuarios registrados en la plataforma para notificar.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La alerta de nuevo contenido es enviada a los usuarios destino. El resultado queda registrado en notification_log.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Catalog Service publica contenido nuevo y llama a NotifyNewContent(content_id, title, description).</td>
    <td>El Notification Service recibe la llamada y construye el correo de alerta con el título y descripción del contenido.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio obtiene la lista de usuarios a notificar y despacha el correo a cada destinatario.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio registra cada envío en notification_log con estado correspondiente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>No hay usuarios registrados para notificar.</td>
    <td>El servicio retorna éxito con cero envíos realizados y registra el evento en el log.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El procesamiento por usuario no debe superar 2 segundos por envío individual.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Se ejecuta cuando el equipo de contenido publica material nuevo en el catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-NT-03. Coordinación requerida con Integrante 2 (Catalog Service) para la llamada gRPC al publicar contenido.</td>
  </tr>
</table>

---

## [CU-NT-04] Consultar Log de Notificaciones

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-NT-04</th>
    <th class="header-azul" colspan="3">Consultar Log de Notificaciones</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Expone el historial de notificaciones enviadas para fines de auditoría y diagnóstico. Permite consultar qué correos se enviaron, a quién, cuándo y con qué resultado (sent/failed). Es accesible mediante llamada gRPC al método GetNotificationLog.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Perfil (para consulta de sus propias notificaciones) · Equipo de operaciones (auditoría general)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">Existen registros en notification_log. El solicitante tiene sesión activa con JWT válido.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El solicitante recibe la lista de notificaciones filtradas. No se modifica ningún dato durante la operación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El solicitante llama al método gRPC GetNotificationLog con filtros opcionales (user_id, event_type, status).</td>
    <td>El API Gateway valida el JWT y redirige la llamada al Notification Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio ejecuta SELECT sobre notification_log aplicando los filtros recibidos.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio retorna la lista de registros con event_type, email, status y timestamp de cada notificación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>No existen registros que coincidan con los filtros aplicados.</td>
    <td>El servicio retorna lista vacía sin error.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta debe retornar en menos de 500 ms para hasta 200 registros.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Consulta de auditoría y diagnóstico.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Baja.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-NT-04 y RF-NT-06. Es una operación de solo lectura. Los datos del log son inmutables una vez registrados para garantizar la integridad de la auditoría.</td>
  </tr>
</table>

---

## [CU-NT-05] Enviar Correo de Cancelación de Suscripción

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">CU-NT-05</th>
    <th class="header-azul" colspan="3">Enviar Correo de Cancelación de Suscripción</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Envía automáticamente un correo de confirmación al usuario cuando este cancela su suscripción activa en la plataforma. Es iniciado por el Subscription Service (a través del API Gateway) mediante llamada gRPC al método SendCancellationEmail tras confirmar la cancelación exitosamente. El correo informa al usuario que su suscripción fue cancelada e invita a reactivarla en cualquier momento.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Sistema — Subscription Service (actor iniciador vía Gateway) · Usuario (destinatario del correo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Subscription Service ha confirmado la cancelación de la suscripción. El Notification Service está activo y conectado al proveedor de correo. El email del usuario es válido y está disponible en el contexto de la sesión JWT.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El correo de cancelación es enviado al email del usuario. El evento queda registrado en notification_events (por el trigger) y el resultado del envío en notification_log con estado "sent" o "failed". La cancelación de la suscripción en el Subscription Service no se ve afectada por el resultado del envío del correo.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="6" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario confirma la cancelación de su suscripción desde la interfaz.</td>
    <td>El API Gateway recibe la solicitud DELETE /subscriptions, valida el JWT y llama al Subscription Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El Subscription Service cancela la suscripción y retorna resultado exitoso al Gateway.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC SendCancellationEmail(user_id, email) del Notification Service de forma fire-and-forget.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El Notification Service inserta un registro en incoming_events con event_type="cancelacion". El trigger trg_queue_notification lo propaga a notification_events con status="pending".</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El EventProcessorService detecta el evento pendiente, construye el correo de cancelación y lo despacha. Registra el resultado en notification_log.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El proveedor de correo retorna error al enviar.</td>
    <td>El servicio registra el evento como "failed" en notification_log. La cancelación ya está confirmada; el fallo del correo no la revierte ni bloquea la respuesta al usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>La llamada gRPC llega con email vacío o user_id inválido.</td>
    <td>El servicio rechaza con error gRPC INVALID_ARGUMENT. No se inserta ningún evento en incoming_events.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El procesamiento interno del evento y el despacho al proveedor debe completarse en menos de 2 segundos. La llamada es fire-and-forget desde el Gateway, por lo que no bloquea la respuesta al usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Se ejecuta cada vez que un usuario cancela su suscripción activa.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media — Notifica al usuario sobre el estado de su cuenta y brinda oportunidad de reactivar la suscripción.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-NT-05 (cancelación). El sub-proceso L3-2 fue actualizado para incluir este tipo de notificación. La tabla incoming_events tiene restricción CHECK que incluye "cancelacion" como event_type válido. La llamada gRPC se registra en gateway/src/subscriptions/subscriptions.controller.ts método cancel().</td>
  </tr>
</table>

---

**Documento preparado por:** Integrante 4 — Rastreador  
**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026
