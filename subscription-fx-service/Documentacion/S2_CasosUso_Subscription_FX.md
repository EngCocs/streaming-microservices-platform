# Sección 2 — Modelo de Casos de Uso (UML)


## Índice

1. [Descripción de actores](#actores)
2. [Diagrama de alto nivel](#alto-nivel)
3. [Primera descomposición](#primera-descomposicion)
4. [Casos de uso expandidos](#expandidos)

---

## 1. Descripción de actores {#actores}

| Representación | Actor | Descripción |
|---|---|---|
|  1 | **Usuario autenticado** | Persona registrada en la plataforma Quetxal TV con sesión activa (JWT válido). Puede gestionar su suscripción y consultar planes con precios en moneda local. |
|  2 | **Subscription Service** | Actor interno del sistema. Invoca al FX Service para obtener tipos de cambio y convertir precios de planes. |
| 3 | **Notification Service** | Actor externo al dominio financiero. Recibe eventos de nueva suscripción para el envío automático de recibos por correo. |

### Stakeholders identificados

| Stakeholder | Descripción |
|---|---|
| Equipo de producto | Interesado en que los planes se muestren correctamente con precios localizados para maximizar conversión. |
| Administrador de la plataforma | Responsable de configurar planes, precios base y monedas disponibles. |
| Proveedor de API de divisas | Servicio externo que provee las tasas de cambio consumidas por el FX Service. |

---

## 2. Diagrama de alto nivel {#alto-nivel}

El diagrama de alto nivel representa el core del negocio del dominio financiero a muy grandes rasgos. Todos los actores deben interactuar con el caso de uso central.

**Caso de uso central:**
> **Gestión financiera de suscripciones y tipo de cambio** — Engloba todo el dominio: selección de planes, suscripciones, cambios, cancelaciones, conversión de moneda y notificaciones.

**Actores que interactúan:**
- Usuario autenticado → gestiona su suscripción y consulta planes
- Subscription Service → consulta tasas de cambio al FX Service
- Notification Service → recibe eventos para envío de recibos


---

## 3. Primera descomposición {#primera-descomposicion}

La primera descomposición detalla los procesos críticos del dominio, agrupando acciones relacionadas sin entrar en especificaciones de pantalla o flujos internos.

### Casos de uso identificados

| Código | Nombre | Descripción general |
|---|---|---|
| CDU001 | Gestión de suscripciones | Engloba ver planes, suscribirse, cambiar plan, cancelar y consultar suscripción actual. |
| CDU002 | Servicio FX | Engloba consulta de tipo de cambio, conversión de precio y manejo de caché Redis. |
| CDU003 | Validar sesión JWT | Validación del token de identidad. Incluido obligatoriamente por CDU001 y CDU002. |
| CDU004 | Notificar recibo por correo | Envío de correo de confirmación al completarse una suscripción. Se extiende desde CDU001. |

### Relaciones del diagrama

**Relaciones `<<include>>`** — se ejecutan siempre como parte del flujo habitual:

- `CDU001 <<include>> CDU003` — Para cualquier operación de suscripción, el sistema siempre debe validar el JWT del usuario.
- `CDU002 <<include>> CDU003` — El FX Service también valida identidad antes de retornar tasas de cambio.
- `CDU001 <<include>> CDU002` — Al listar planes o suscribirse, el Subscription Service siempre consulta al FX Service para convertir precios.

**Relaciones `<<extend>>`** — flujos opcionales que pueden ocurrir tras ejecutar un caso de uso:

- `CDU001 <<extend>> CDU004` — Después de completarse una suscripción exitosa, opcionalmente (según el evento generado) se dispara la notificación de recibo al Notification Service.


---

## 4. Casos de uso expandidos {#expandidos}

Los casos de uso expandidos se encuentran documentados en el archivo:  
**`CU_Subscription_FX_Service.md`**

Cada expandido incluye:
- Nombre, Código, Actores, Descripción
- Precondiciones y Postcondiciones
- Flujo principal numerado
- Flujos alternos (FA1, FA2...)
- Flujos de excepción
- Reglas de negocio y reglas de calidad

### Expandidos de CDU001 — Gestión de suscripciones

| Código | Nombre |
|---|---|
| CDU001.1 | Ver planes disponibles con precio local |
| CDU001.2 | Suscribirse a un plan |
| CDU001.3 | Cambiar de plan |
| CDU001.4 | Cancelar suscripción |
| CDU001.5 | Consultar suscripción actual |

### Expandidos de CDU002 — Servicio FX

| Código | Nombre |
|---|---|
| CDU002.1 | Consultar tipo de cambio (con caché Redis) |

---


