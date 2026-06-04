

## 1.1 Requerimientos Funcionales (RF)

### Backend — Subscription Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-01 | El sistema debe permitir listar todos los planes de suscripción disponibles (Básico, Estándar, Premium) con sus características y precio base. | Alta |
| RF-02 | El sistema debe permitir a un usuario autenticado suscribirse a un plan, registrando la suscripción, el pago simulado y el historial mediante el procedimiento almacenado `sp_register_subscription`. | Alta |
| RF-03 | El sistema debe permitir a un usuario autenticado consultar los detalles de su suscripción activa actual mediante la vista `vw_current_subscription_by_account`. | Alta |
| RF-04 | El sistema debe permitir a un usuario autenticado cambiar su plan de suscripción activo a uno diferente, registrando el cambio en el historial. | Media |
| RF-05 | El sistema debe permitir a un usuario autenticado cancelar su suscripción activa, actualizando el estado a `CANCELLED` y registrando el evento en el historial. | Media |
| RF-06 | El sistema debe impedir que un usuario se suscriba a un plan si ya posee una suscripción activa vigente, retornando el error `ALREADY_SUBSCRIBED`. | Alta |
| RF-07 | El sistema debe impedir un cambio de plan si el plan destino es el mismo que el plan actual, retornando el error `SAME_PLAN`. | Media |
| RF-08 | El sistema debe registrar cada cambio de plan y cancelación en la tabla `subscription_history` para mantener trazabilidad. | Alta |
| RF-09 | El sistema debe emitir un evento hacia el Notification Service al completarse una nueva suscripción, para el envío automático del recibo por correo. | Alta |
| RF-10 | El sistema debe exponer todos sus métodos únicamente a través de contratos gRPC definidos en el archivo `.proto` del servicio. | Alta |

### Backend — FX Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-11 | El sistema debe consultar y retornar el tipo de cambio entre dos divisas solicitadas (ej. USD a GTQ). | Alta |
| RF-12 | El sistema debe implementar una capa de caché con Redis para almacenar las tasas de cambio consultadas, con una política TTL configurable (valor sugerido: 3600 segundos). | Alta |
| RF-13 | El sistema debe retornar la tasa desde Redis si existe y el TTL es vigente (cache hit), evitando llamadas innecesarias a la API externa. | Alta |
| RF-14 | En caso de cache miss, el sistema debe consultar la API externa de divisas, almacenar la tasa obtenida en Redis con TTL y retornarla al solicitante. | Alta |
| RF-15 | El sistema debe convertir el precio de un plan al precio equivalente en la moneda local del usuario utilizando la tasa de cambio vigente. | Alta |
| RF-16 | En caso de que Redis no esté disponible, el sistema debe realizar la consulta directamente a la API externa de divisas sin interrumpir el servicio. | Media |
| RF-17 | En caso de que tanto Redis como la API externa no estén disponibles, el sistema debe consultar la tabla `exchange_rate_fallback` en base de datos y retornar la última tasa conocida. | Media |
| RF-18 | Si no existe ninguna fuente disponible para obtener la tasa, el sistema debe retornar el error `FX_UNAVAILABLE` y presentar los precios en la moneda base (USD). | Media |
| RF-19 | El sistema debe permitir forzar la actualización de la caché de tasas de cambio mediante el método gRPC `RefreshExchangeRateCache`. | Baja |

### Frontend — Pantalla de Planes y Suscripción

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-20 | La interfaz debe mostrar al usuario una pantalla con todos los planes disponibles, incluyendo nombre, características y precio en la moneda local detectada. | Alta |
| RF-21 | La interfaz debe permitir al usuario seleccionar un plan y confirmar la suscripción mediante un botón de acción. | Alta |
| RF-22 | La interfaz debe mostrar un panel de administración de cuenta donde el usuario pueda ver su suscripción actual, cambiar de plan o cancelar. | Alta |
| RF-23 | La interfaz debe mostrar una confirmación visual al completarse exitosamente una suscripción o cambio de plan. | Media |
| RF-24 | La interfaz debe mostrar mensajes de error claros y descriptivos cuando una operación falle (plan ya activo, mismo plan, error de servicio). | Media |
| RF-25 | La interfaz debe indicar visualmente cuando los precios se muestran en moneda base (USD) debido a indisponibilidad del servicio FX. | Baja |

---

## 1.2 Requerimientos No Funcionales (RNF)

| ID | Atributo | Requerimiento | Métrica |
|---|---|---|---|
| RNF-01 | **Rendimiento** | El Subscription Service debe responder a consultas de planes en menos de 300ms bajo condiciones normales de operación. | Tiempo de respuesta ≤ 300ms en el percentil 95. |
| RNF-02 | **Rendimiento** | El FX Service debe responder en menos de 100ms cuando la tasa esté en caché (cache hit). | Tiempo de respuesta ≤ 100ms con cache hit. |
| RNF-03 | **Rendimiento** | El FX Service debe responder en menos de 2000ms cuando deba consultar la API externa (cache miss). | Tiempo de respuesta ≤ 2000ms con cache miss. |
| RNF-04 | **Disponibilidad** | El servicio debe estar disponible al menos el 99% del tiempo durante el período de evaluación del proyecto. | Uptime ≥ 99%. |
| RNF-05 | **Seguridad** | Ningún cliente externo puede invocar directamente los métodos gRPC del servicio; toda solicitud debe pasar por el API Gateway con JWT válido. | 0 endpoints gRPC expuestos directamente al exterior. |
| RNF-06 | **Seguridad** | Las credenciales, URLs de base de datos, claves de Redis y tokens de API externa deben gestionarse exclusivamente mediante variables de entorno en archivos `.env`, nunca en el código fuente. | 0 credenciales hardcodeadas en el repositorio. |
| RNF-07 | **Escalabilidad** | El servicio debe poder ejecutarse como contenedor Docker independiente y ser replicable horizontalmente sin cambios en el código. | Servicio dockerizado y stateless. |
| RNF-08 | **Mantenibilidad** | El código debe seguir los principios SOLID. Cada responsabilidad (lógica de negocio, acceso a datos, comunicación gRPC) debe estar en capas separadas. | Revisión de arquitectura por el equipo en Pull Request. |
| RNF-09 | **Portabilidad** | El servicio debe poder desplegarse tanto en entorno local (`docker-compose.local.yml`) como en la nube (`docker-compose.cloud.yml`) sin modificar el código fuente. | 2 archivos Docker Compose funcionales. |
| RNF-10 | **Confiabilidad** | Ante la indisponibilidad de Redis o la API externa de divisas, el sistema debe degradarse de forma controlada sin retornar errores no manejados al cliente. | 0 errores 500 no controlados por fallos de dependencias externas. |
| RNF-11 | **Trazabilidad** | Todos los cambios de plan y cancelaciones deben quedar registrados en `subscription_history` con timestamp y motivo. | 100% de las operaciones de cambio/cancelación registradas en historial. |
| RNF-12 | **Usabilidad** | La pantalla de planes debe cargar y mostrar precios convertidos en menos de 3 segundos en condiciones normales. | Tiempo de carga de pantalla ≤ 3s. |

---

