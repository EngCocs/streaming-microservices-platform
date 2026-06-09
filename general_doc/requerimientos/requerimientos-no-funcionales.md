# Requerimientos No Funcionales

## 1. Subscription Service y FX Service

| ID | Atributo | Requerimiento | Metricas / criterio verificable |
|---|---|---|---|
| RNF-01 | Rendimiento | El Subscription Service debe responder a consultas de planes en menos de 300ms bajo condiciones normales de operacion. | Tiempo de respuesta <= 300ms en el percentil 95. |
| RNF-02 | Rendimiento | El FX Service debe responder en menos de 100ms cuando la tasa este en cache (cache hit). | Tiempo de respuesta <= 100ms con cache hit. |
| RNF-03 | Rendimiento | El FX Service debe responder en menos de 2000ms cuando deba consultar la API externa (cache miss). | Tiempo de respuesta <= 2000ms con cache miss. |
| RNF-04 | Disponibilidad | El servicio debe estar disponible al menos el 99% del tiempo durante el periodo de evaluacion del proyecto. | Uptime >= 99%. |
| RNF-05 | Seguridad | Ningun cliente externo puede invocar directamente los metodos gRPC del servicio; toda solicitud debe pasar por el API Gateway con JWT valido. | 0 endpoints gRPC expuestos directamente al exterior. |
| RNF-06 | Seguridad | Las credenciales, URLs de base de datos, claves de Redis y tokens de API externa deben gestionarse exclusivamente mediante variables de entorno en archivos `.env`, nunca en el codigo fuente. | 0 credenciales hardcodeadas en el repositorio. |
| RNF-07 | Escalabilidad | El servicio debe poder ejecutarse como contenedor Docker independiente y ser replicable horizontalmente sin cambios en el codigo. | Servicio dockerizado y stateless. |
| RNF-08 | Mantenibilidad | El codigo debe seguir los principios SOLID. Cada responsabilidad (logica de negocio, acceso a datos, comunicacion gRPC) debe estar en capas separadas. | Revision de arquitectura por el equipo en Pull Request. |
| RNF-09 | Portabilidad | El servicio debe poder desplegarse tanto en entorno local (`docker-compose.local.yml`) como en la nube (`docker-compose.cloud.yml`) sin modificar el codigo fuente. | 2 archivos Docker Compose funcionales. |
| RNF-10 | Confiabilidad | Ante la indisponibilidad de Redis o la API externa de divisas, el sistema debe degradarse de forma controlada sin retornar errores no manejados al cliente. | 0 errores 500 no controlados por fallos de dependencias externas. |
| RNF-11 | Trazabilidad | Todos los cambios de plan y cancelaciones deben quedar registrados en `subscription_history` con timestamp y motivo. | 100% de las operaciones de cambio/cancelacion registradas en historial. |
| RNF-12 | Usabilidad | La pantalla de planes debe cargar y mostrar precios convertidos en menos de 3 segundos en condiciones normales. | Tiempo de carga de pantalla <= 3s. |

## 2. Playback y Notification Service

| ID | Atributo | Requerimiento | Metricas / criterio verificable |
|---|---|---|---|
| RNF-PE-01 | Rendimiento | El metodo `SaveProgress` debe completarse en menos de 300 ms bajo condiciones normales de carga, incluyendo la ejecucion del procedimiento almacenado en la base de datos. | `< 300 ms p95` |
| RNF-PE-02 | Rendimiento | La consulta `GetRecentPlayback` sobre la vista de base de datos debe retornar resultados en menos de 500 ms para un perfil con hasta 100 registros de historial. | `< 500 ms p95` |
| RNF-PE-03 | Rendimiento | El procesamiento interno del evento de notificacion y el despacho al proveedor de correo debe completarse en menos de 2 segundos desde que el Notification Service recibe el evento. | `< 2 s` de procesamiento interno |
| RNF-RE-01 | Disponibilidad y confiabilidad | El servicio desplegado en Google Cloud Platform debe mantener una disponibilidad minima del 99% durante el periodo de evaluacion del proyecto, asegurada mediante las politicas de reinicio configuradas en `docker-compose.cloud.yml`. | `>= 99% uptime` |
| RNF-RE-02 | Disponibilidad y confiabilidad | Si el envio de un correo falla por error del proveedor externo, el sistema debe registrar el evento con estado "fallido" en el log de notificaciones sin interrumpir el flujo principal del negocio ni lanzar una excepcion no controlada. | `0 errores no controlados` |
| RNF-RE-03 | Integridad | El procedimiento almacenado de guardado de progreso debe garantizar atomicidad: o se completa la operacion completa (insercion o actualizacion) o no se persiste ningun cambio, evitando registros en estado inconsistente. | `ACID en transacciones` |
| RNF-SE-01 | Seguridad | El servicio debe extraer el identificador del perfil activo exclusivamente del token JWT propagado por el API Gateway. Ninguna operacion de lectura o escritura de historial debe aceptar un `perfil_id` arbitrario sin validacion de identidad previa. | `0 accesos sin JWT valido` |
| RNF-SE-02 | Seguridad | Todas las credenciales del servicio (host y contrasena de BD, credenciales SMTP, puertos) deben gestionarse exclusivamente mediante variables de entorno definidas en archivos `.env`. El archivo `.env` real no debe subirse al repositorio bajo ninguna circunstancia. | `0 credenciales en el repo` |
| RNF-SE-03 | Seguridad | El servicio no debe exponer ningun puerto HTTP publico. Toda comunicacion debe realizarse a traves del canal gRPC interno, accesible unicamente desde la red interna de contenedores definida en Docker Compose. | `Sin puertos HTTP publicos` |
| RNF-MN-01 | Mantenibilidad | El codigo del servicio debe aplicar los principios SOLID: responsabilidad unica por clase o modulo, interfaces segregadas para los repositorios de playback y notificacion, e inversion de dependencias para facilitar pruebas unitarias y cambios futuros. | Principios SOLID aplicados |
| RNF-MN-02 | Mantenibilidad | Todo cambio en el codigo del servicio debe integrarse a la rama `develop` exclusivamente mediante Pull Request aprobado por al menos un integrante del equipo. Los commits directos a `main` o `develop` estan prohibidos. | `100% cambios por PR` |
| RNF-MN-03 | Documentacion | Cada componente del servicio (casos de uso, ER, diagrama de secuencia, contratos `.proto`, Dockerfile y evidencia de pruebas) debe estar documentado en el documento tecnico en formato Markdown. Los elementos no documentados no seran tomados en cuenta en la calificacion. | `100% entregables documentados` |
| RNF-PO-01 | Portabilidad | El Playback & Notification Service y su base de datos deben contar cada uno con su propio Dockerfile. El servicio debe poder inicializarse en cualquier entorno compatible con Docker sin configuracion manual adicional fuera de las variables de entorno. | `Dockerfile por componente` |
| RNF-PO-02 | Portabilidad | El servicio debe estar configurado tanto en `docker-compose.local.yml` (entorno de desarrollo local) como en `docker-compose.cloud.yml` (entorno de produccion en GCP), con variables de entorno, volumenes y politicas de reinicio apropiadas para cada entorno. | `2 entornos configurados` |

## 4. Auth Service y Gestión de Perfiles

| ID | Atributo | Requerimiento | Métricas / criterio verificable |
|---|---|---|---|
| RNF-AUTH-01 | Rendimiento | La validación de un JWT (`ValidateToken`) debe completarse en menos de 50 ms, ya que se ejecuta en cada solicitud protegida del API Gateway. | `< 50 ms p95` |
| RNF-AUTH-02 | Rendimiento | El proceso de registro de cuenta (incluyendo creación de perfil principal y encolado de notificación) debe completarse en menos de 500 ms bajo condiciones normales. | `< 500 ms p95` |
| RNF-AUTH-03 | Seguridad | Las contraseñas de usuario deben almacenarse exclusivamente como hash bcrypt con factor de costo mínimo de 10. Ningún componente del sistema puede almacenar o retornar contraseñas en texto plano. | `0 contraseñas en texto plano en BD o logs` |
| RNF-AUTH-04 | Seguridad | Los JWT deben firmarse con clave secreta almacenada en variables de entorno. La clave nunca debe estar en el código fuente ni en el repositorio. | `0 claves hardcodeadas en el repo` |
| RNF-AUTH-05 | Seguridad | Los mensajes de error ante credenciales inválidas no deben revelar si el email existe o no en el sistema, para evitar enumeración de usuarios. | Respuesta genérica ante credenciales incorrectas |
| RNF-AUTH-06 | Seguridad | Ningún cliente externo puede invocar directamente los métodos gRPC del servicio; toda solicitud debe pasar por el API Gateway. | `0 puertos gRPC expuestos al exterior` |
| RNF-AUTH-07 | Disponibilidad | El Auth Service debe estar disponible al menos el 99% del tiempo durante el periodo de evaluación del proyecto, dado que todos los servicios dependen de la validación de JWT. | `>= 99% uptime` |
| RNF-AUTH-08 | Mantenibilidad | El código debe separar responsabilidades: controlador gRPC, servicio de dominio (AuthService, ProfilesService) y acceso a datos en capas independientes. | Arquitectura por capas verificada en PR |
| RNF-AUTH-09 | Portabilidad | El Auth Service y su base de datos deben contar cada uno con su propio Dockerfile y poder inicializarse con Docker Compose sin configuración manual adicional fuera de las variables de entorno. | `Dockerfile por componente` |
| RNF-AUTH-10 | Trazabilidad | El intento de inicio de sesión fallido debe registrarse en el log de la aplicación con timestamp y email (sin contraseña), para análisis de seguridad. | `100% de intentos fallidos registrados en log` |

---

## 3. Catalogo, busqueda, detalle y calificaciones

| ID | Atributo | Requerimiento | Metricas / criterio verificable |
|---|---|---|---|
| RNF-CAT-01 | Tiempo de respuesta del catalogo | La consulta del catalogo debe responder en un maximo de 2 segundos bajo carga normal. | `<= 2 s` |
| RNF-CAT-02 | Tiempo de respuesta de busqueda | La busqueda por titulo debe responder en un maximo de 2 segundos bajo carga normal. | `<= 2 s` |
| RNF-CAT-03 | Tiempo de respuesta de filtros | Los filtros por categoria o genero deben responder en un maximo de 2 segundos bajo carga normal. | `<= 2 s` |
| RNF-CAT-04 | Tiempo de respuesta del detalle | La consulta de detalle de contenido debe responder en un maximo de 2 segundos bajo carga normal. | `<= 2 s` |
| RNF-CAT-05 | Disponibilidad en nube | El microservicio debe estar disponible durante la evaluacion en Google Cloud Platform. | Disponible durante la evaluacion en GCP. |
| RNF-CAT-06 | Disponibilidad local | El microservicio debe poder levantarse localmente mediante Docker Compose para pruebas de desarrollo. | Levantamiento local con Docker Compose. |
| RNF-CAT-07 | Comunicacion interna | Todas las operaciones del modulo deben exponerse internamente mediante gRPC y Protocol Buffers. | gRPC + Protocol Buffers. |
| RNF-CAT-08 | Seguridad de acceso | Ningun cliente externo debe comunicarse directamente con el microservicio; toda solicitud debe pasar por el API Gateway. | Paso obligatorio por API Gateway. |
| RNF-CAT-09 | Persistencia independiente | El modulo debe tener su propia base de datos independiente, siguiendo el patron Database per Microservice. | Base de datos propia por microservicio. |
| RNF-CAT-10 | Optimizacion de consultas | El catalogo debe consultar una vista de base de datos para simplificar y optimizar la cartelera. | Uso de vista de BD. |
| RNF-CAT-11 | Integridad de datos | El sistema no debe mostrar contenido marcado como no disponible, borrador o eliminado logicamente. | 0 contenido no disponible mostrado. |
| RNF-CAT-12 | Paginacion | Las consultas de catalogo y busqueda deben soportar paginacion. | Paginacion habilitada. |
| RNF-CAT-13 | Mantenibilidad | El codigo debe separarse en adaptador gRPC, servicios de dominio, repositorios y modelos. | Separacion por capas. |
| RNF-CAT-14 | Configuracion segura | URLs, credenciales, puertos y secretos deben manejarse mediante variables de entorno y archivos `.env`. | Variables de entorno. |
| RNF-CAT-15 | Portabilidad | El microservicio y sus dependencias deben ejecutarse dentro de contenedores Docker. | Contenedorizacion. |
| RNF-CAT-16 | Despliegue cloud | El modulo debe poder ejecutarse en el entorno de nube definido por `docker-compose.cloud.yml`. | Despliegue cloud definido. |
| RNF-CAT-17 | Despliegue local | El modulo debe poder ejecutarse en el entorno local definido por `docker-compose.local.yml`. | Despliegue local definido. |
| RNF-CAT-18 | Documentacion | Cada operacion del modulo debe estar documentada en requerimientos, casos de uso y diagramas. | Documentacion completa por operacion. |
| RNF-CAT-19 | Tolerancia a errores | Si ocurre un error de base de datos, el sistema debe devolver una respuesta controlada sin exponer informacion sensible. | Respuesta controlada ante error de BD. |
| RNF-CAT-20 | Compatibilidad poliglota | El contrato Protocol Buffers debe permitir consumo desde servicios en TypeScript, Go o Python. | Compatibilidad con TypeScript, Go y Python. |
| RNF-RES-01 | Tiempo de respuesta de calificacion | El registro o actualizacion de una calificacion debe responder en un maximo de 2 segundos bajo carga normal. | `<= 2 s` |
| RNF-RES-02 | Tiempo de calculo de recomendacion | El calculo del porcentaje global de recomendacion debe ejecutarse en un maximo de 1 segundo por contenido consultado. | `<= 1 s` por contenido |
| RNF-RES-03 | Consistencia de calificaciones | El sistema debe garantizar una unica calificacion vigente por combinacion de `profile_id` y `content_id`. | Una sola calificacion vigente por par. |
| RNF-RES-04 | Integridad referencial del contenido | No debe registrarse una calificacion para un contenido inexistente o no disponible. | 0 calificaciones invalidas registradas. |
| RNF-RES-05 | Validacion de identidad | Toda calificacion debe estar asociada a un perfil activo validado. | Perfil activo validado. |
| RNF-RES-06 | Tolerancia ante error de identidad | Si falla la validacion del perfil activo, el sistema debe rechazar la calificacion sin modificar datos. | Rechazo sin cambios persistidos. |
| RNF-RES-07 | Persistencia transaccional | El registro o actualizacion de calificaciones debe ejecutarse de forma consistente para evitar duplicados o datos incompletos. | Operacion transaccional consistente. |
| RNF-RES-08 | Auditoria | El sistema debe registrar creacion o actualizacion de calificaciones mediante trigger o mecanismo equivalente. | Auditoria activa por trigger o equivalente. |
| RNF-RES-09 | Actualizacion del porcentaje | El porcentaje global de recomendacion debe actualizarse despues de registrar o modificar una calificacion. | Actualizacion posterior a cada cambio. |
| RNF-RES-10 | Seguridad de acceso | Las operaciones de calificacion no deben exponerse directamente al cliente externo; deben pasar por el API Gateway. | Paso obligatorio por API Gateway. |
| RNF-RES-11 | Comunicacion interna | Las operaciones de calificacion deben exponerse por gRPC y Protocol Buffers. | gRPC + Protocol Buffers. |
| RNF-RES-12 | Validacion de estrellas | Si se usa calificacion por estrellas, el valor debe estar dentro del rango definido, por ejemplo de 1 a 5. | Rango de 1 a 5. |
| RNF-RES-13 | Validacion de recomendacion | Si se usa pulgar arriba/abajo, el valor debe aceptar unicamente recomendacion positiva o negativa. | Valores positivos o negativos. |
| RNF-RES-14 | Manejo de errores | Si la calificacion es invalida, el sistema debe devolver un mensaje claro sin registrar la operacion. | Error claro y sin persistencia. |
| RNF-RES-15 | Separacion de responsabilidades | La logica de calificacion debe estar separada de la logica de consulta de catalogo, aunque esten en el mismo microservicio. | Separacion logica de catalogo y calificacion. |
| RNF-RES-16 | Persistencia programable | El calculo del porcentaje global debe implementarse como funcion de base de datos. | Funcion de BD. |
| RNF-RES-17 | Escalabilidad | El modulo debe permitir que el calculo de recomendaciones funcione con multiples calificaciones por contenido sin cambiar el contrato externo. | Sin cambios en el contrato externo. |
| RNF-RES-18 | Trazabilidad | Cada calificacion debe conservar fecha de creacion y fecha de actualizacion. | Fechas de creacion y actualizacion. |
| RNF-RES-19 | Documentacion | Las variantes de estrellas y pulgar arriba/abajo deben documentarse dentro del caso de uso Calificar contenido. | Documentacion de variantes. |
| RNF-RES-20 | Compatibilidad con comunidad | El porcentaje global debe reflejar el agregado de calificaciones de multiples perfiles o usuarios. | Agregado multiusuario. |
