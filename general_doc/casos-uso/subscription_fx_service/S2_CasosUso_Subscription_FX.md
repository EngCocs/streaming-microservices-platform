# CUN-03: Subscription Service & FX Service
## Descripciones Textuales de Casos de Uso
**Módulo:** Gestión de Suscripciones y Tipo de Cambio (FX)  
**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026

---

## Tabla de Contenidos

- [Diagramas de Casos de Uso](#diagramas-de-casos-de-uso)
- [NIVEL 3 — Sub-procesos de Negocio](#nivel-3--sub-procesos-de-negocio)
  - [L3-1 — Gestionar Suscripciones](#l3-1--gestionar-suscripciones)
  - [L3-2 — Gestionar Tipo de Cambio FX](#l3-2--gestionar-tipo-de-cambio-fx)
- [NIVEL 4 — Casos de Uso del Negocio](#nivel-4--casos-de-uso-del-negocio)
  - [UC-SUB-01 — Ver Planes Disponibles](#uc-sub-01--ver-planes-disponibles)
  - [UC-SUB-02 — Suscribirse a un Plan](#uc-sub-02--suscribirse-a-un-plan)
  - [UC-SUB-03 — Consultar Suscripción Actual](#uc-sub-03--consultar-suscripción-actual)
  - [UC-SUB-04 — Cambiar de Plan](#uc-sub-04--cambiar-de-plan)
  - [UC-SUB-05 — Cancelar Suscripción](#uc-sub-05--cancelar-suscripción)
  - [UC-FX-01 — Consultar Tipo de Cambio](#uc-fx-01--consultar-tipo-de-cambio)
  - [UC-FX-02 — Convertir Precio de Plan](#uc-fx-02--convertir-precio-de-plan)
  - [UC-FX-03 — Refrescar Caché de Tipo de Cambio](#uc-fx-03--refrescar-caché-de-tipo-de-cambio)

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

### Diagrama 1 — Primera Descomposición

![Diagrama de primera descomposición](Descomposicion.png)

---

### Diagrama 2 — Casos de Uso Expandidos — Parte 1

![Casos de uso expandidos parte 1](Expandidos1.png)

---

### Diagrama 3 — Casos de Uso Expandidos — Parte 2

![Casos de uso expandidos parte 2](Expandidos2.png)

---

### Diagrama 4 — Casos de Uso Expandidos — Parte 3

![Casos de uso expandidos parte 3](Expandidos3.png)

---

## NIVEL 3 — Sub-procesos de Negocio

---

## [L3-1] Gestionar Suscripciones

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-1</th>
    <th class="header-azul" colspan="3">Gestionar Suscripciones</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV gestiona el ciclo de vida completo de las suscripciones de los usuarios. Abarca la consulta de planes con precios convertidos a moneda local, la suscripción inicial a un plan, la consulta del estado actual de la suscripción, el cambio de plan y la cancelación. Cada operación de suscripción requiere un JWT válido y el sistema integra automáticamente al FX Service para mostrar precios localizados. Las operaciones de nueva suscripción y cancelación disparan notificaciones automáticas al Notification Service.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado · Notification Service (actor externo, recibe eventos)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Subscription Service está en ejecución con conexión a la base de datos. El usuario tiene JWT válido propagado por el API Gateway. El FX Service está disponible o existe tasa de cambio en caché Redis.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El estado de suscripción del usuario queda registrado correctamente. Los cambios se reflejan en la tabla subscription_history. Las notificaciones por correo se disparan de forma asíncrona (fire-and-forget) sin bloquear la respuesta principal.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El usuario accede a la sección de planes de Quetxal TV.</td>
    <td>La operación invoca ListPlans al Subscription Service, que a su vez llama a ConvertPlanPrice en el FX Service para mostrar precios en moneda local del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El usuario selecciona un plan y confirma la suscripción.</td>
    <td>La operación ejecuta SubscribeToPlan verificando que no haya suscripción activa previa, registra la nueva suscripción y notifica al Notification Service (fire-and-forget) con SendReceiptEmail.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El usuario accede a la sección "Mi suscripción" para revisar su plan actual.</td>
    <td>La operación ejecuta GetCurrentSubscription, obtiene los detalles del plan activo y convierte el precio a moneda local mediante el FX Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>El usuario decide cancelar su suscripción y confirma la acción.</td>
    <td>La operación ejecuta CancelSubscription, actualiza el estado a cancelado con fecha de cancelación, registra en subscription_history y notifica al Notification Service con SendCancellationEmail.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El usuario intenta suscribirse teniendo ya una suscripción activa.</td>
    <td>El Subscription Service retorna error ALREADY_SUBSCRIBED. El cliente informa al usuario que debe cancelar o cambiar el plan actual.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El JWT del usuario ha expirado o es inválido.</td>
    <td>El sistema retorna error UNAUTHENTICATED. El cliente redirige al usuario al flujo de inicio de sesión.</td>
  </tr>
</table>

---

## [L3-2] Gestionar Tipo de Cambio FX

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-2</th>
    <th class="header-azul" colspan="3">Gestionar Tipo de Cambio FX</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso interno mediante el cual el FX Service consulta, almacena en caché y retorna tasas de cambio entre divisas para que el Subscription Service pueda mostrar precios localizados. Implementa una estrategia de caché en Redis con TTL configurable para minimizar llamadas a la API externa de divisas. Ante fallos en Redis, consulta la API directamente; ante fallos totales, expone la tasa de fallback desde base de datos. Permite además la actualización forzada de la caché mediante un método administrativo.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Subscription Service (actor interno que invoca el FX Service) · Administrador de la plataforma (refresco manual de caché)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El FX Service está en ejecución. Redis está disponible (condición normal). Los códigos de moneda solicitados siguen el estándar ISO 4217.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El Subscription Service recibe la tasa de cambio vigente. La tasa queda almacenada en Redis para solicitudes subsiguientes dentro del TTL configurado. En caso de fallo total se utiliza la tasa de la tabla exchange_rate_fallback.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Subscription Service invoca GetExchangeRate al FX Service con moneda origen y destino (ej. USD → GTQ).</td>
    <td>El FX Service valida los códigos de moneda y consulta la caché Redis usando la clave compuesta (ej. rate:USD:GTQ).</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>Redis retorna la tasa vigente dentro del TTL configurado (cache hit).</td>
    <td>El FX Service retorna directamente la tasa almacenada sin llamar a la API externa, reduciendo latencia y costos.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El Subscription Service invoca ConvertPlanPrice con un precio base en USD y la moneda destino.</td>
    <td>El FX Service ejecuta internamente GetExchangeRate, aplica la conversión (precio_local = precio_base × tasa) y retorna el precio convertido con el código de moneda destino.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>El administrador o proceso programado invoca RefreshExchangeRateCache.</td>
    <td>El FX Service consulta la API externa de divisas para todos los pares soportados, actualiza Redis con los nuevos valores y reinicia el TTL de cada entrada.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>Redis no tiene tasa vigente (cache miss).</td>
    <td>El FX Service consulta la API externa de divisas, almacena la nueva tasa en Redis con TTL y retorna la tasa actualizada. El flujo continúa normalmente.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>La API externa de divisas no está disponible.</td>
    <td>El FX Service consulta la tabla exchange_rate_fallback en base de datos y retorna la última tasa conocida. Si tampoco hay fallback, retorna error FX_UNAVAILABLE.</td>
  </tr>
  <tr>
    <td class="celda-numero">E3</td>
    <td>El par de monedas solicitado no está soportado.</td>
    <td>El FX Service retorna error INVALID_ARGUMENT indicando que el par de monedas no está disponible en el sistema.</td>
  </tr>
</table>

---

## NIVEL 4 — Casos de Uso del Negocio

---

## UC-SUB-01 — Ver Planes Disponibles

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-SUB-01</th>
    <th class="header-azul" colspan="3">Ver Planes Disponibles</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>ListPlans</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Usuario autenticado / Visitante</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">Existe al menos un plan activo en el sistema. El FX Service está disponible o hay tasa de cambio en caché Redis.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza los planes disponibles (Básico, Estándar, Premium) con sus precios convertidos a moneda local.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="8" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El usuario accede a la sección de planes de Quetxal TV.</td>
    <td>El cliente envía una solicitud ListPlans al Subscription Service, incluyendo la moneda local del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El Subscription Service valida el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Subscription Service invoca ConvertPlanPrice al FX Service para cada plan.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El FX Service consulta la caché Redis; si hay tasa vigente, retorna la conversión sin llamar a la API externa.</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El Subscription Service retorna la lista de planes con nombre, descripción, calidad de video, cantidad de perfiles y precio en moneda local.</td>
  </tr>
  <tr>
    <td class="celda-numero">6</td>
    <td>El cliente presenta al usuario los tres planes con sus precios localizados.</td>
    <td>—</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Caché Redis expirada:</strong> El FX Service no encuentra tasa vigente. Llama a la API externa, actualiza Redis con el TTL configurado y retorna la tasa. El flujo continúa en el paso 5.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El FX Service no está disponible.</td>
    <td>El Subscription Service retorna error UNAVAILABLE. El cliente muestra mensaje de error al usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El JWT del usuario es inválido o ha expirado.</td>
    <td>El sistema retorna error UNAUTHENTICATED. El cliente redirige al usuario al flujo de inicio de sesión.</td>
  </tr>
</table>

---

## UC-SUB-02 — Suscribirse a un Plan

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-SUB-02</th>
    <th class="header-azul" colspan="3">Suscribirse a un Plan</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>SubscribeToPlan</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa (JWT válido). El usuario no tiene una suscripción activa vigente. El plan seleccionado existe y está activo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La suscripción queda registrada con estado activo. El usuario recibe un correo de recibo generado automáticamente por el Notification Service.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="10" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El usuario selecciona un plan y confirma la suscripción.</td>
    <td>El cliente envía SubscribeToPlan al Subscription Service con el ID del plan y el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El Subscription Service valida el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Subscription Service verifica que el usuario no tenga ya una suscripción activa.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El Subscription Service registra la nueva suscripción en base de datos con fecha de inicio, plan elegido y estado activo.</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El Subscription Service notifica al Notification Service (fire-and-forget) enviando SendReceiptEmail con los detalles del plan.</td>
  </tr>
  <tr>
    <td class="celda-numero">6</td>
    <td>—</td>
    <td>El Notification Service encola el correo de recibo y lo envía automáticamente al usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">7</td>
    <td>—</td>
    <td>El Subscription Service retorna confirmación de suscripción exitosa al cliente.</td>
  </tr>
  <tr>
    <td class="celda-numero">8</td>
    <td>El cliente muestra al usuario el mensaje de confirmación y los detalles del nuevo plan.</td>
    <td>—</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Usuario ya tiene suscripción activa:</strong> El Subscription Service detecta suscripción vigente. Retorna error ALREADY_SUBSCRIBED. El cliente informa al usuario que debe cancelar o cambiar el plan actual.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El plan solicitado no existe o está inactivo.</td>
    <td>El sistema retorna error NOT_FOUND. El usuario debe seleccionar otro plan.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>Falla al persistir la suscripción en base de datos.</td>
    <td>El sistema retorna error INTERNAL. No se genera evento de notificación. El usuario puede reintentar.</td>
  </tr>
  <tr>
    <td class="celda-numero">E3</td>
    <td>El JWT del usuario es inválido o ha expirado.</td>
    <td>El sistema retorna error UNAUTHENTICATED. El cliente redirige al usuario al flujo de inicio de sesión.</td>
  </tr>
</table>

---

## UC-SUB-03 — Consultar Suscripción Actual

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-SUB-03</th>
    <th class="header-azul" colspan="3">Consultar Suscripción Actual</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>GetCurrentSubscription</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa (JWT válido).</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza los detalles completos de su suscripción activa, incluyendo el precio en moneda local.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="8" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El usuario accede a la sección "Mi suscripción" en la plataforma.</td>
    <td>El cliente envía GetCurrentSubscription al Subscription Service con el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El Subscription Service valida el JWT y extrae el ID de cuenta.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Subscription Service consulta la suscripción activa del usuario en la base de datos.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El Subscription Service invoca al FX Service para convertir el precio del plan a la moneda local.</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El Subscription Service retorna: nombre del plan, calidad, cantidad de perfiles, precio en moneda local, fecha de inicio y estado.</td>
  </tr>
  <tr>
    <td class="celda-numero">6</td>
    <td>El cliente presenta al usuario el resumen de su suscripción actual.</td>
    <td>—</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Sin suscripción activa:</strong> No existe suscripción vigente. El sistema retorna hasSubscription: false. El cliente muestra opción para suscribirse.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El JWT del usuario es inválido o ha expirado.</td>
    <td>El sistema retorna error UNAUTHENTICATED. El cliente redirige al usuario al flujo de inicio de sesión.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El FX Service no está disponible para convertir el precio.</td>
    <td>El sistema retorna el precio en moneda base (USD) con indicador visual en la interfaz.</td>
  </tr>
</table>

---

## UC-SUB-04 — Cambiar de Plan

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-SUB-04</th>
    <th class="header-azul" colspan="3">Cambiar de Plan</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>ChangePlan</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa (JWT válido). El usuario tiene una suscripción activa. El plan destino existe y es diferente al plan actual.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La suscripción del usuario queda actualizada con el nuevo plan. El cambio queda registrado en subscription_history con la fecha efectiva.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="8" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El usuario revisa los planes disponibles y selecciona un plan diferente al actual.</td>
    <td>El cliente envía ChangePlan al Subscription Service con el ID del nuevo plan y el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El Subscription Service valida el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Subscription Service verifica que el usuario tiene suscripción activa y que el plan destino es diferente al actual.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El Subscription Service actualiza el registro de suscripción con el nuevo plan y registra el cambio en subscription_history.</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El Subscription Service retorna confirmación del cambio al cliente.</td>
  </tr>
  <tr>
    <td class="celda-numero">6</td>
    <td>El cliente muestra al usuario el mensaje de confirmación con los detalles del nuevo plan activo.</td>
    <td>—</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Mismo plan:</strong> El Subscription Service detecta que el plan destino es igual al actual. Retorna error SAME_PLAN. Se informa al usuario.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El plan destino no existe o está inactivo.</td>
    <td>El sistema retorna error NOT_FOUND. El usuario debe seleccionar otro plan.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>Falla al actualizar en base de datos.</td>
    <td>El sistema retorna error INTERNAL. El plan no se cambia. El usuario puede reintentar.</td>
  </tr>
  <tr>
    <td class="celda-numero">E3</td>
    <td>El JWT del usuario es inválido o ha expirado.</td>
    <td>El sistema retorna error UNAUTHENTICATED. El cliente redirige al usuario al flujo de inicio de sesión.</td>
  </tr>
</table>

---

## UC-SUB-05 — Cancelar Suscripción

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-SUB-05</th>
    <th class="header-azul" colspan="3">Cancelar Suscripción</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>CancelSubscription</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa (JWT válido). El usuario tiene una suscripción activa.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La suscripción queda registrada con estado cancelado y fecha de cancelación. El usuario recibe correo de confirmación generado por el Notification Service. El cambio queda registrado en subscription_history.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="12" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El usuario accede a la configuración de su cuenta y selecciona "Cancelar suscripción".</td>
    <td>El sistema solicita confirmación explícita al usuario antes de proceder.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El usuario confirma la cancelación.</td>
    <td>El cliente envía CancelSubscription al Subscription Service con el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El Subscription Service valida el JWT del usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El Subscription Service verifica que el usuario tiene suscripción activa.</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El Subscription Service actualiza el estado de la suscripción a cancelado y registra la fecha de cancelación en subscription_history.</td>
  </tr>
  <tr>
    <td class="celda-numero">6</td>
    <td>—</td>
    <td>El Subscription Service notifica al Notification Service (fire-and-forget) con SendCancellationEmail.</td>
  </tr>
  <tr>
    <td class="celda-numero">7</td>
    <td>—</td>
    <td>El Notification Service encola y envía automáticamente el correo de confirmación de cancelación al usuario.</td>
  </tr>
  <tr>
    <td class="celda-numero">8</td>
    <td>—</td>
    <td>El Subscription Service retorna confirmación de cancelación exitosa al cliente.</td>
  </tr>
  <tr>
    <td class="celda-numero">9</td>
    <td>El cliente actualiza la interfaz indicando que no hay suscripción activa.</td>
    <td>—</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Usuario no confirma la cancelación:</strong> El usuario rechaza la confirmación en el paso 2. El flujo se cancela; la suscripción permanece activa.</td>
  </tr>
  <tr>
    <td class="celda-numero">A2</td>
    <td colspan="2"><strong>Sin suscripción activa:</strong> El Subscription Service no encuentra suscripción vigente. Retorna error NOT_FOUND. Se informa al usuario.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>Falla al actualizar en base de datos.</td>
    <td>El sistema retorna error INTERNAL. La suscripción no se cancela. No se genera evento de notificación. El usuario puede reintentar.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El JWT del usuario es inválido o ha expirado.</td>
    <td>El sistema retorna error UNAUTHENTICATED. El cliente redirige al usuario al flujo de inicio de sesión.</td>
  </tr>
</table>

---

## UC-FX-01 — Consultar Tipo de Cambio

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-FX-01</th>
    <th class="header-azul" colspan="3">Consultar Tipo de Cambio</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>GetExchangeRate</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Subscription Service (actor interno)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El FX Service está en ejecución. Se proporcionan códigos de moneda ISO 4217 válidos.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El Subscription Service recibe la tasa de cambio vigente. La tasa queda almacenada en caché Redis para solicitudes subsiguientes.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="6" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Subscription Service invoca GetExchangeRate al FX Service especificando moneda origen y destino (ej. USD → GTQ).</td>
    <td>El FX Service valida los códigos de moneda.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El FX Service consulta la caché Redis usando como clave el par de monedas (ej. rate:USD:GTQ).</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>Redis retorna la tasa de cambio vigente (cache hit dentro del TTL configurado).</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El FX Service retorna la tasa de cambio al Subscription Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Cache miss:</strong> Redis no retorna tasa vigente. El FX Service consulta la API externa de divisas, almacena la nueva tasa en Redis con TTL y retorna la tasa actualizada.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>La API externa de divisas no está disponible (caché expirada).</td>
    <td>El FX Service retorna error UNAVAILABLE al Subscription Service. Se consulta fallback en base de datos.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El par de monedas solicitado no está soportado.</td>
    <td>El FX Service retorna error INVALID_ARGUMENT indicando que el par de monedas no está disponible.</td>
  </tr>
</table>

---

## UC-FX-02 — Convertir Precio de Plan

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-FX-02</th>
    <th class="header-azul" colspan="3">Convertir Precio de Plan</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>ConvertPlanPrice</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Subscription Service (actor interno)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El FX Service está en ejecución. Se dispone de un precio base en USD y una moneda destino válida.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El Subscription Service recibe el precio del plan expresado en la moneda local del usuario, listo para presentarse en la interfaz.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="7" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Subscription Service invoca ConvertPlanPrice al FX Service con el precio base del plan (USD) y la moneda destino.</td>
    <td>El FX Service valida los parámetros: precio mayor a cero y monedas válidas.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El FX Service ejecuta internamente GetExchangeRate para obtener la tasa del par solicitado.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El FX Service aplica la conversión: precio_local = precio_base × tasa_de_cambio.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El FX Service retorna el precio convertido con el código de moneda destino al Subscription Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">5</td>
    <td>—</td>
    <td>El Subscription Service incluye el precio convertido en la respuesta al cliente.</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Misma moneda origen y destino:</strong> No hay conversión necesaria. El FX Service retorna el mismo precio sin invocar la caché ni la API externa.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El precio base es negativo o cero.</td>
    <td>El FX Service retorna error INVALID_ARGUMENT.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>Caché expirada y API externa caída.</td>
    <td>El FX Service retorna error UNAVAILABLE. El Subscription Service propaga el error al cliente.</td>
  </tr>
</table>

---

## UC-FX-03 — Refrescar Caché de Tipo de Cambio

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-FX-03</th>
    <th class="header-azul" colspan="3">Refrescar Caché de Tipo de Cambio</th>
  </tr>
  <tr>
    <td class="label-gris">Método gRPC</td>
    <td colspan="3"><code>RefreshExchangeRateCache</code></td>
  </tr>
  <tr>
    <td class="label-gris">Actor principal</td>
    <td colspan="3">Administrador de la plataforma / Proceso programado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El FX Service está en ejecución. Redis está disponible. La API externa de divisas está accesible.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La caché Redis contiene las tasas de cambio actualizadas. Las solicitudes subsiguientes usarán los valores más recientes.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El administrador o proceso automatizado invoca RefreshExchangeRateCache al FX Service.</td>
    <td>El FX Service llama a la API externa para obtener tasas actualizadas para todos los pares soportados.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>Por cada par de monedas, el FX Service actualiza el valor en Redis con la nueva tasa y reinicia el TTL.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El FX Service retorna confirmación de actualización exitosa indicando los pares actualizados.</td>
  </tr>
  <tr>
    <td class="celda-numero">A1</td>
    <td colspan="2"><strong>Fallo parcial:</strong> Solo algunos pares fallan en actualizarse. El FX Service actualiza los exitosos, registra los fallidos en el log y retorna respuesta parcial.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>La API externa de divisas no está disponible.</td>
    <td>El FX Service no modifica la caché Redis existente. Retorna error UNAVAILABLE. Las tasas anteriores permanecen vigentes hasta que expiren por TTL.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>Redis no está disponible.</td>
    <td>El FX Service no puede escribir las tasas actualizadas. Retorna error INTERNAL. Las tasas anteriores permanecen vigentes.</td>
  </tr>
</table>

---

**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026
