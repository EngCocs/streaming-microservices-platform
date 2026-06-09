# Requerimientos Funcionales

## 1. Subscription Service y FX Service

### 1.1 Subscription Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-01 | El sistema debe permitir listar todos los planes de suscripcion disponibles (Basico, Estandar, Premium) con sus caracteristicas y precio base. | Alta |
| RF-02 | El sistema debe permitir a un usuario autenticado suscribirse a un plan, registrando la suscripcion, el pago simulado y el historial mediante el procedimiento almacenado `sp_register_subscription`. | Alta |
| RF-03 | El sistema debe permitir a un usuario autenticado consultar los detalles de su suscripcion activa actual mediante la vista `vw_current_subscription_by_account`. | Alta |
| RF-04 | El sistema debe permitir a un usuario autenticado cambiar su plan de suscripcion activo a uno diferente, registrando el cambio en el historial. | Media |
| RF-05 | El sistema debe permitir a un usuario autenticado cancelar su suscripcion activa, actualizando el estado a `CANCELLED` y registrando el evento en el historial. | Media |
| RF-06 | El sistema debe impedir que un usuario se suscriba a un plan si ya posee una suscripcion activa vigente, retornando el error `ALREADY_SUBSCRIBED`. | Alta |
| RF-07 | El sistema debe impedir un cambio de plan si el plan destino es el mismo que el plan actual, retornando el error `SAME_PLAN`. | Media |
| RF-08 | El sistema debe registrar cada cambio de plan y cancelacion en la tabla `subscription_history` para mantener trazabilidad. | Alta |
| RF-09 | El sistema debe emitir un evento hacia el Notification Service al completarse una nueva suscripcion, para el envio automatico del recibo por correo. | Alta |
| RF-10 | El sistema debe exponer todos sus metodos unicamente a traves de contratos gRPC definidos en el archivo `.proto` del servicio. | Alta |

### 1.2 FX Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-11 | El sistema debe consultar y retornar el tipo de cambio entre dos divisas solicitadas (ej. USD a GTQ). | Alta |
| RF-12 | El sistema debe implementar una capa de cache con Redis para almacenar las tasas de cambio consultadas, con una politica TTL configurable (valor sugerido: 3600 segundos). | Alta |
| RF-13 | El sistema debe retornar la tasa desde Redis si existe y el TTL es vigente (cache hit), evitando llamadas innecesarias a la API externa. | Alta |
| RF-14 | En caso de cache miss, el sistema debe consultar la API externa de divisas, almacenar la tasa obtenida en Redis con TTL y retornarla al solicitante. | Alta |
| RF-15 | El sistema debe convertir el precio de un plan al precio equivalente en la moneda local del usuario utilizando la tasa de cambio vigente. | Alta |
| RF-16 | En caso de que Redis no este disponible, el sistema debe realizar la consulta directamente a la API externa de divisas sin interrumpir el servicio. | Media |
| RF-17 | En caso de que tanto Redis como la API externa no esten disponibles, el sistema debe consultar la tabla `exchange_rate_fallback` en base de datos y retornar la ultima tasa conocida. | Media |
| RF-18 | Si no existe ninguna fuente disponible para obtener la tasa, el sistema debe retornar el error `FX_UNAVAILABLE` y presentar los precios en la moneda base (USD). | Media |
| RF-19 | El sistema debe permitir forzar la actualizacion de la cache de tasas de cambio mediante el metodo gRPC `RefreshExchangeRateCache`. | Baja |

### 1.3 Frontend de suscripcion

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-20 | La interfaz debe mostrar al usuario una pantalla con todos los planes disponibles, incluyendo nombre, caracteristicas y precio en la moneda local detectada. | Alta |
| RF-21 | La interfaz debe permitir al usuario seleccionar un plan y confirmar la suscripcion mediante un boton de accion. | Alta |
| RF-22 | La interfaz debe mostrar un panel de administracion de cuenta donde el usuario pueda ver su suscripcion actual, cambiar de plan o cancelar. | Alta |
| RF-23 | La interfaz debe mostrar una confirmacion visual al completarse exitosamente una suscripcion o cambio de plan. | Media |
| RF-24 | La interfaz debe mostrar mensajes de error claros y descriptivos cuando una operacion falle (plan ya activo, mismo plan, error de servicio). | Media |
| RF-25 | La interfaz debe indicar visualmente cuando los precios se muestran en moneda base (USD) debido a indisponibilidad del servicio FX. | Baja |

---

## 2. Playback y Notification Service

### 2.1 Playback Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-01 | El sistema debe registrar el progreso de visualizacion de un perfil sobre un contenido, almacenando el identificador del contenido, el tipo (pelicula o serie) y el minuto exacto donde se detuvo la reproduccion. | Alta |
| RF-02 | Para contenido de tipo serie, el sistema debe almacenar adicionalmente el numero de temporada y el numero de capitulo correspondiente al punto donde el usuario detuvo la reproduccion. | Alta |
| RF-03 | El sistema debe permitir consultar el punto de reanudacion de un contenido para un perfil especifico, devolviendo la temporada, capitulo y minuto exacto para permitir la reanudacion inmediata sin intervencion manual del usuario. | Alta |
| RF-04 | El sistema debe exponer una consulta que retorne los contenidos vistos recientemente por un perfil, ordenados por fecha de ultima actividad descendente, incluyendo el progreso almacenado de cada uno. | Alta |
| RF-05 | El historial de reproduccion y el progreso de visualizacion deben mantenerse de forma independiente por perfil dentro de una misma cuenta, sin que los datos de un perfil afecten los de otro. | Alta |
| RF-06 | El sistema debe permitir que un perfil elimine un contenido especifico de su historial de reproduccion, borrando el progreso almacenado asociado a ese contenido. | Media |
| RF-07 | Si ya existe un registro de progreso para el par (perfil, contenido), el sistema debe actualizarlo con los nuevos valores en lugar de crear un registro duplicado. Este comportamiento debe implementarse mediante un procedimiento almacenado. | Alta |

### 2.2 Notification Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-08 | El sistema debe enviar automaticamente un correo electronico de bienvenida y confirmacion al correo del usuario cuando este complete exitosamente el proceso de registro de una nueva cuenta. | Alta |
| RF-09 | El sistema debe enviar automaticamente un correo de confirmacion de compra cuando un usuario suscriba o modifique un plan, incluyendo el detalle del plan adquirido y la fecha de la transaccion. | Alta |
| RF-10 | El sistema debe ser capaz de enviar notificaciones por correo a los usuarios registrados cuando se publique nuevo contenido en el catalogo, de acuerdo a los eventos que reciba del resto del sistema. | Media |
| RF-11 | El sistema debe mantener un registro de cada notificacion enviada, incluyendo el tipo de correo, el destinatario, la fecha de envio y el estado del resultado (enviado o fallido). | Media |
| RF-12 | El sistema debe utilizar triggers de base de datos para insertar eventos en una tabla de notificaciones pendientes cuando ocurran acciones relevantes (registro o compra). El servicio de notificaciones debe consumir dichos eventos para procesar y enviar el correo correspondiente. | Alta |
| RF-13 | El sistema debe exponer un metodo gRPC que permita consultar el log de notificaciones enviadas, filtrable por usuario o tipo de notificacion, para fines de auditoria y diagnostico. | Baja |

### 2.3 Objetos de base de datos e integracion

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-14 | Debe existir un procedimiento almacenado que encapsule la logica de insertar un nuevo registro de progreso o actualizar el existente para el par (perfil_id, contenido_id), garantizando la integridad transaccional de la operacion. | Alta |
| RF-15 | Debe existir una vista de base de datos que consolide los contenidos con reproduccion incompleta por perfil, ordenados por ultima actividad, para simplificar la consulta del historial reciente sin logica adicional en la aplicacion. | Alta |
| RF-16 | Debe existir un trigger de base de datos que se active automaticamente tras la insercion de un registro de usuario nuevo o de una suscripcion confirmada, insertando el evento correspondiente en la tabla de notificaciones pendientes para ser procesado por el Notification Service. | Alta |
| RF-17 | Todos los metodos del servicio deben estar definidos en archivos `.proto` y expuestos mediante un servidor gRPC. Ningun cliente externo puede acceder directamente al servicio; toda comunicacion debe pasar por el API Gateway. | Alta |
| RF-18 | El servicio debe recibir el identificador del perfil activo desde el contexto de la sesion propagado por el API Gateway mediante JWT, y utilizarlo para aislar todas las operaciones de historial y progreso. | Alta |

---

## 3. Catalogo, busqueda, detalle y calificaciones

### 3.1 Catalogo

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-CAT-01 | El sistema debe permitir al usuario consultar el catalogo general de contenido multimedia disponible en la plataforma. | Alta |
| RF-CAT-02 | El sistema debe mostrar unicamente contenido publicado o disponible para visualizacion. | Alta |
| RF-CAT-03 | El sistema debe consultar una vista de cartelera para obtener el catalogo de forma optimizada. | Alta |
| RF-CAT-04 | El sistema debe mostrar informacion basica del contenido: titulo, tipo, descripcion breve, ano de lanzamiento y porcentaje global de recomendacion. | Alta |
| RF-CAT-05 | El sistema debe permitir al usuario buscar contenido por titulo. | Alta |
| RF-CAT-06 | El sistema debe permitir al usuario aplicar filtros por categoria. | Alta |
| RF-CAT-07 | El sistema debe permitir al usuario aplicar filtros por genero. | Alta |
| RF-CAT-08 | El sistema debe permitir combinar criterios de busqueda y filtrado, por ejemplo titulo mas categoria o genero. | Media |
| RF-CAT-09 | El sistema debe mostrar resultados de busqueda y filtrado unicamente con contenido publicado o disponible. | Alta |
| RF-CAT-10 | El sistema debe mostrar un mensaje cuando no existan resultados que coincidan con los criterios ingresados. | Media |
| RF-CAT-11 | El sistema debe permitir al usuario seleccionar un contenido para consultar su detalle. | Alta |
| RF-CAT-12 | El sistema debe mostrar la ficha tecnica del contenido seleccionado. | Alta |
| RF-CAT-13 | La ficha tecnica debe incluir como minimo titulo, descripcion, tipo de contenido, duracion, ano de lanzamiento, clasificacion, categorias y generos. | Alta |
| RF-CAT-14 | El sistema debe mostrar el reparto o actores asociados al contenido. | Media |
| RF-CAT-15 | El sistema debe diferenciar entre peliculas y series dentro del catalogo y en la vista de detalle. | Alta |
| RF-CAT-16 | Si el contenido es una serie, el sistema debe permitir consultar temporadas y capitulos asociados. | Media |
| RF-CAT-17 | Si el contenido es una pelicula, el sistema debe mostrar su duracion como contenido unitario. | Media |
| RF-CAT-18 | El sistema debe mostrar el porcentaje global de recomendacion en el catalogo, resultados de busqueda, filtros y detalle. | Alta |
| RF-CAT-19 | El sistema debe exponer las operaciones de catalogo, busqueda, filtrado y detalle mediante gRPC y Protocol Buffers. | Alta |
| RF-CAT-20 | El sistema debe permitir que el API Gateway consulte el modulo sin exponer directamente el microservicio al cliente externo. | Alta |

## 4. Auth Service y Gestión de Perfiles

### 4.1 Auth Service

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-AUTH-01 | El sistema debe permitir registrar una nueva cuenta con nombre, correo electrónico y contraseña. Al completarse el registro, debe crearse automáticamente un perfil principal y encolarse el correo de bienvenida en el Notification Service. | Alta |
| RF-AUTH-02 | El sistema debe permitir iniciar sesión con correo electrónico y contraseña. Ante credenciales válidas debe emitir un JWT firmado con payload `{ accountId, email, jwtId, expiresAt }`. | Alta |
| RF-AUTH-03 | El sistema debe permitir cerrar sesión invalidando el JWT activo mediante su `jwtId`, de forma que solicitudes posteriores con ese token sean rechazadas por el API Gateway aunque el tiempo de expiración no haya vencido. | Alta |
| RF-AUTH-04 | El sistema debe permitir renovar el JWT de acceso mediante un refresh token válido, emitiendo un nuevo token con un nuevo `jwtId` y tiempo de expiración renovado sin requerir que el usuario ingrese sus credenciales nuevamente. | Alta |
| RF-AUTH-05 | El sistema debe exponer el método `ValidateToken` vía gRPC para que el API Gateway pueda verificar la autenticidad y vigencia de cualquier JWT, retornando el payload decodificado en caso de ser válido. | Alta |
| RF-AUTH-06 | El sistema debe soportar inicio de sesión mediante proveedor OAuth externo. Si el email del proveedor ya existe en el sistema, debe vincularse a la cuenta existente sin crear duplicados. Si no existe, debe crearse una cuenta nueva automáticamente. | Media |

### 4.2 Gestión de Perfiles

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-PROF-01 | El sistema debe permitir a un usuario autenticado crear perfiles adicionales en su cuenta, hasta el límite máximo permitido por su plan de suscripción activo. Cada perfil debe tener nombre obligatorio y avatar opcional. | Alta |
| RF-PROF-02 | El sistema debe permitir a un usuario autenticado consultar la lista completa de perfiles asociados a su cuenta, incluyendo nombre, avatar y si es el perfil principal. | Alta |
| RF-PROF-03 | El sistema debe permitir a un usuario autenticado actualizar el nombre y/o avatar de cualquier perfil de su cuenta. | Media |
| RF-PROF-04 | El sistema debe permitir a un usuario autenticado eliminar perfiles secundarios de su cuenta. El perfil principal (`isDefault = true`) no puede ser eliminado bajo ninguna circunstancia. | Media |

---

### 3.2 Reseñas y calificaciones

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-RES-01 | El sistema debe permitir consultar el porcentaje global de recomendacion de un contenido. | Alta |
| RF-RES-02 | El sistema debe calcular el porcentaje global de recomendacion a partir de las calificaciones de la comunidad. | Alta |
| RF-RES-03 | El sistema debe mostrar el porcentaje global de recomendacion asociado al contenido consultado. | Alta |
| RF-RES-04 | El sistema debe permitir al usuario calificar un contenido multimedia. | Alta |
| RF-RES-05 | El sistema debe permitir calificar contenido mediante estrellas. | Media |
| RF-RES-06 | El sistema debe permitir recomendar contenido mediante pulgar arriba o pulgar abajo. | Media |
| RF-RES-07 | El sistema debe asociar cada calificacion al perfil activo del usuario. | Alta |
| RF-RES-08 | El sistema debe validar que el contenido exista antes de registrar una calificacion. | Alta |
| RF-RES-09 | El sistema debe validar que el usuario tenga sesion y perfil activo antes de registrar una calificacion. | Alta |
| RF-RES-10 | El sistema debe evitar que un mismo perfil registre mas de una calificacion vigente para el mismo contenido. | Alta |
| RF-RES-11 | Si el perfil ya califico previamente el contenido, el sistema debe actualizar la calificacion existente. | Media |
| RF-RES-12 | Si el perfil no ha calificado previamente el contenido, el sistema debe registrar una nueva calificacion. | Alta |
| RF-RES-13 | El sistema debe registrar fecha y hora de creacion de una calificacion. | Media |
| RF-RES-14 | El sistema debe registrar fecha y hora de actualizacion cuando una calificacion sea modificada. | Media |
| RF-RES-15 | Despues de registrar o actualizar una calificacion, el sistema debe recalcular el porcentaje global de recomendacion. | Alta |
| RF-RES-16 | El sistema debe implementar una funcion de base de datos para calcular el porcentaje global de recomendacion. | Alta |
| RF-RES-17 | El sistema debe devolver una confirmacion cuando la calificacion sea registrada o actualizada correctamente. | Media |
| RF-RES-18 | El sistema debe mostrar un mensaje de error cuando la calificacion enviada tenga un valor invalido. | Media |
| RF-RES-19 | El sistema debe exponer las operaciones de calificacion y consulta de porcentaje global mediante gRPC y Protocol Buffers. | Alta |
| RF-RES-20 | El sistema debe permitir que el API Gateway invoque el modulo sin exponer directamente el microservicio al cliente externo. | Alta |
