# RF y RNF — Módulo de Catálogo y Reseñas/Calificaciones

**Proyecto:** Quetxal TV  
**Módulos:**  
- Módulo 3: Catálogo, Búsqueda y Detalle  
- Módulo 4: Sistema de Calificaciones Dinámico  

---

## 1. Alcance del módulo

El módulo de **Catálogo, Búsqueda y Detalle** permite al usuario consultar el catálogo de películas y series, buscar contenido, filtrar por categorías o géneros y ver el detalle de un contenido seleccionado, incluyendo ficha técnica y reparto.

El módulo de **Reseñas/Calificaciones** permite al usuario valorar contenido mediante estrellas o mediante pulgar arriba/abajo. Además, el sistema calcula y muestra el porcentaje global de recomendación basado en las calificaciones de la comunidad.

---

## 2. Requerimientos funcionales — Catálogo, Búsqueda y Detalle

| Código | Requerimiento funcional | Prioridad | Caso de uso |
|---|---|---|---|
| RF-CAT-01 | El sistema debe permitir al usuario consultar el catálogo general de contenido multimedia disponible en la plataforma. | Alta | UC-CAT-01 |
| RF-CAT-02 | El sistema debe mostrar únicamente contenido publicado o disponible para visualización. | Alta | UC-CAT-01 |
| RF-CAT-03 | El sistema debe consultar una vista de cartelera para obtener el catálogo de forma optimizada. | Alta | UC-CAT-01 |
| RF-CAT-04 | El sistema debe mostrar información básica del contenido: título, tipo, descripción breve, año de lanzamiento y porcentaje global de recomendación. | Alta | UC-CAT-01 |
| RF-CAT-05 | El sistema debe permitir al usuario buscar contenido por título. | Alta | UC-CAT-02 |
| RF-CAT-06 | El sistema debe permitir al usuario aplicar filtros por categoría. | Alta | UC-CAT-03 |
| RF-CAT-07 | El sistema debe permitir al usuario aplicar filtros por género. | Alta | UC-CAT-03 |
| RF-CAT-08 | El sistema debe permitir combinar criterios de búsqueda y filtrado, por ejemplo título más categoría o género. | Media | UC-CAT-02, UC-CAT-03 |
| RF-CAT-09 | El sistema debe mostrar resultados de búsqueda y filtrado únicamente con contenido publicado o disponible. | Alta | UC-CAT-02, UC-CAT-03 |
| RF-CAT-10 | El sistema debe mostrar un mensaje cuando no existan resultados que coincidan con los criterios ingresados. | Media | UC-CAT-02, UC-CAT-03 |
| RF-CAT-11 | El sistema debe permitir al usuario seleccionar un contenido para consultar su detalle. | Alta | UC-CAT-04 |
| RF-CAT-12 | El sistema debe mostrar la ficha técnica del contenido seleccionado. | Alta | UC-CAT-04 |
| RF-CAT-13 | La ficha técnica debe incluir como mínimo título, descripción, tipo de contenido, duración, año de lanzamiento, clasificación, categorías y géneros. | Alta | UC-CAT-04 |
| RF-CAT-14 | El sistema debe mostrar el reparto o actores asociados al contenido. | Media | UC-CAT-04 |
| RF-CAT-15 | El sistema debe diferenciar entre películas y series dentro del catálogo y en la vista de detalle. | Alta | UC-CAT-04 |
| RF-CAT-16 | Si el contenido es una serie, el sistema debe permitir consultar temporadas y capítulos asociados. | Media | UC-CAT-04 |
| RF-CAT-17 | Si el contenido es una película, el sistema debe mostrar su duración como contenido unitario. | Media | UC-CAT-04 |
| RF-CAT-18 | El sistema debe mostrar el porcentaje global de recomendación en el catálogo, resultados de búsqueda, filtros y detalle. | Alta | UC-CAT-01, UC-CAT-02, UC-CAT-03, UC-CAT-04 |
| RF-CAT-19 | El sistema debe exponer las operaciones de catálogo, búsqueda, filtrado y detalle mediante gRPC y Protocol Buffers. | Alta | UC-CAT-01, UC-CAT-02, UC-CAT-03, UC-CAT-04 |
| RF-CAT-20 | El sistema debe permitir que el API Gateway consulte el módulo sin exponer directamente el microservicio al cliente externo. | Alta | UC-CAT-01, UC-CAT-02, UC-CAT-03, UC-CAT-04 |

---

## 3. Requerimientos funcionales — Reseñas/Calificaciones

| Código | Requerimiento funcional | Prioridad | Caso de uso |
|---|---|---|---|
| RF-RES-01 | El sistema debe permitir consultar el porcentaje global de recomendación de un contenido. | Alta | UC-RAT-04 |
| RF-RES-02 | El sistema debe calcular el porcentaje global de recomendación a partir de las calificaciones de la comunidad. | Alta | UC-RAT-04 |
| RF-RES-03 | El sistema debe mostrar el porcentaje global de recomendación asociado al contenido consultado. | Alta | UC-RAT-04 |
| RF-RES-04 | El sistema debe permitir al usuario calificar un contenido multimedia. | Alta | UC-RAT-01 |
| RF-RES-05 | El sistema debe permitir calificar contenido mediante estrellas. | Media | UC-RAT-02 |
| RF-RES-06 | El sistema debe permitir recomendar contenido mediante pulgar arriba o pulgar abajo. | Media | UC-RAT-03 |
| RF-RES-07 | El sistema debe asociar cada calificación al perfil activo del usuario. | Alta | UC-RAT-01 |
| RF-RES-08 | El sistema debe validar que el contenido exista antes de registrar una calificación. | Alta | UC-RAT-01 |
| RF-RES-09 | El sistema debe validar que el usuario tenga sesión y perfil activo antes de registrar una calificación. | Alta | UC-RAT-01 |
| RF-RES-10 | El sistema debe evitar que un mismo perfil registre más de una calificación vigente para el mismo contenido. | Alta | UC-RAT-01 |
| RF-RES-11 | Si el perfil ya calificó previamente el contenido, el sistema debe actualizar la calificación existente. | Media | UC-RAT-01 |
| RF-RES-12 | Si el perfil no ha calificado previamente el contenido, el sistema debe registrar una nueva calificación. | Alta | UC-RAT-01 |
| RF-RES-13 | El sistema debe registrar fecha y hora de creación de una calificación. | Media | UC-RAT-01 |
| RF-RES-14 | El sistema debe registrar fecha y hora de actualización cuando una calificación sea modificada. | Media | UC-RAT-01 |
| RF-RES-15 | Después de registrar o actualizar una calificación, el sistema debe recalcular el porcentaje global de recomendación. | Alta | UC-RAT-01, UC-RAT-04 |
| RF-RES-16 | El sistema debe implementar una función de base de datos para calcular el porcentaje global de recomendación. | Alta | UC-RAT-04 |
| RF-RES-17 | El sistema debe devolver una confirmación cuando la calificación sea registrada o actualizada correctamente. | Media | UC-RAT-01 |
| RF-RES-18 | El sistema debe mostrar un mensaje de error cuando la calificación enviada tenga un valor inválido. | Media | UC-RAT-01 |
| RF-RES-19 | El sistema debe exponer las operaciones de calificación y consulta de porcentaje global mediante gRPC y Protocol Buffers. | Alta | UC-RAT-01, UC-RAT-04 |
| RF-RES-20 | El sistema debe permitir que el API Gateway invoque el módulo sin exponer directamente el microservicio al cliente externo. | Alta | UC-RAT-01, UC-RAT-04 |

---

## 4. Requerimientos no funcionales — Catálogo, Búsqueda y Detalle

| Código | Requerimiento no funcional | Especificación cuantitativa | Prioridad |
|---|---|---|---|
| RNF-CAT-01 | Tiempo de respuesta del catálogo | La consulta del catálogo debe responder en un máximo de 2 segundos bajo carga normal. | Alta |
| RNF-CAT-02 | Tiempo de respuesta de búsqueda | La búsqueda por título debe responder en un máximo de 2 segundos bajo carga normal. | Alta |
| RNF-CAT-03 | Tiempo de respuesta de filtros | Los filtros por categoría o género deben responder en un máximo de 2 segundos bajo carga normal. | Alta |
| RNF-CAT-04 | Tiempo de respuesta del detalle | La consulta de detalle de contenido debe responder en un máximo de 2 segundos bajo carga normal. | Alta |
| RNF-CAT-05 | Disponibilidad en nube | El microservicio debe estar disponible durante la evaluación en Google Cloud Platform. | Alta |
| RNF-CAT-06 | Disponibilidad local | El microservicio debe poder levantarse localmente mediante Docker Compose para pruebas de desarrollo. | Alta |
| RNF-CAT-07 | Comunicación interna | Todas las operaciones del módulo deben exponerse internamente mediante gRPC y Protocol Buffers. | Alta |
| RNF-CAT-08 | Seguridad de acceso | Ningún cliente externo debe comunicarse directamente con el microservicio; toda solicitud debe pasar por el API Gateway. | Alta |
| RNF-CAT-09 | Persistencia independiente | El módulo debe tener su propia base de datos independiente, siguiendo el patrón Database per Microservice. | Alta |
| RNF-CAT-10 | Optimización de consultas | El catálogo debe consultar una vista de base de datos para simplificar y optimizar la cartelera. | Alta |
| RNF-CAT-11 | Integridad de datos | El sistema no debe mostrar contenido marcado como no disponible, borrador o eliminado lógicamente. | Alta |
| RNF-CAT-12 | Paginación | Las consultas de catálogo y búsqueda deben soportar paginación. | Media |
| RNF-CAT-13 | Mantenibilidad | El código debe separarse en adaptador gRPC, servicios de dominio, repositorios y modelos. | Media |
| RNF-CAT-14 | Configuración segura | URLs, credenciales, puertos y secretos deben manejarse mediante variables de entorno y archivos `.env`. | Alta |
| RNF-CAT-15 | Portabilidad | El microservicio y sus dependencias deben ejecutarse dentro de contenedores Docker. | Alta |
| RNF-CAT-16 | Despliegue cloud | El módulo debe poder ejecutarse en el entorno de nube definido por `docker-compose.cloud.yml`. | Alta |
| RNF-CAT-17 | Despliegue local | El módulo debe poder ejecutarse en el entorno local definido por `docker-compose.local.yml`. | Media |
| RNF-CAT-18 | Documentación | Cada operación del módulo debe estar documentada en requerimientos, casos de uso y diagramas. | Alta |
| RNF-CAT-19 | Tolerancia a errores | Si ocurre un error de base de datos, el sistema debe devolver una respuesta controlada sin exponer información sensible. | Alta |
| RNF-CAT-20 | Compatibilidad políglota | El contrato Protocol Buffers debe permitir consumo desde servicios en TypeScript, Go o Python. | Alta |

---

## 5. Requerimientos no funcionales — Reseñas/Calificaciones

| Código | Requerimiento no funcional | Especificación cuantitativa | Prioridad |
|---|---|---|---|
| RNF-RES-01 | Tiempo de respuesta de calificación | El registro o actualización de una calificación debe responder en un máximo de 2 segundos bajo carga normal. | Alta |
| RNF-RES-02 | Tiempo de cálculo de recomendación | El cálculo del porcentaje global de recomendación debe ejecutarse en un máximo de 1 segundo por contenido consultado. | Alta |
| RNF-RES-03 | Consistencia de calificaciones | El sistema debe garantizar una única calificación vigente por combinación de `profile_id` y `content_id`. | Alta |
| RNF-RES-04 | Integridad referencial del contenido | No debe registrarse una calificación para un contenido inexistente o no disponible. | Alta |
| RNF-RES-05 | Validación de identidad | Toda calificación debe estar asociada a un perfil activo validado. | Alta |
| RNF-RES-06 | Tolerancia ante error de identidad | Si falla la validación del perfil activo, el sistema debe rechazar la calificación sin modificar datos. | Alta |
| RNF-RES-07 | Persistencia transaccional | El registro o actualización de calificaciones debe ejecutarse de forma consistente para evitar duplicados o datos incompletos. | Alta |
| RNF-RES-08 | Auditoría | El sistema debe registrar creación o actualización de calificaciones mediante trigger o mecanismo equivalente. | Media |
| RNF-RES-09 | Actualización del porcentaje | El porcentaje global de recomendación debe actualizarse después de registrar o modificar una calificación. | Alta |
| RNF-RES-10 | Seguridad de acceso | Las operaciones de calificación no deben exponerse directamente al cliente externo; deben pasar por el API Gateway. | Alta |
| RNF-RES-11 | Comunicación interna | Las operaciones de calificación deben exponerse por gRPC y Protocol Buffers. | Alta |
| RNF-RES-12 | Validación de estrellas | Si se usa calificación por estrellas, el valor debe estar dentro del rango definido, por ejemplo de 1 a 5. | Media |
| RNF-RES-13 | Validación de recomendación | Si se usa pulgar arriba/abajo, el valor debe aceptar únicamente recomendación positiva o negativa. | Media |
| RNF-RES-14 | Manejo de errores | Si la calificación es inválida, el sistema debe devolver un mensaje claro sin registrar la operación. | Media |
| RNF-RES-15 | Separación de responsabilidades | La lógica de calificación debe estar separada de la lógica de consulta de catálogo, aunque estén en el mismo microservicio. | Media |
| RNF-RES-16 | Persistencia programable | El cálculo del porcentaje global debe implementarse como función de base de datos. | Alta |
| RNF-RES-17 | Escalabilidad | El módulo debe permitir que el cálculo de recomendaciones funcione con múltiples calificaciones por contenido sin cambiar el contrato externo. | Media |
| RNF-RES-18 | Trazabilidad | Cada calificación debe conservar fecha de creación y fecha de actualización. | Media |
| RNF-RES-19 | Documentación | Las variantes de estrellas y pulgar arriba/abajo deben documentarse dentro del caso de uso Calificar contenido. | Alta |
| RNF-RES-20 | Compatibilidad con comunidad | El porcentaje global debe reflejar el agregado de calificaciones de múltiples perfiles o usuarios. | Alta |

---

## 6. Reglas de negocio del módulo

| Código | Regla de negocio |
|---|---|
| RN-CAT-01 | El catálogo solo debe mostrar contenido publicado o disponible. |
| RN-CAT-02 | Un contenido puede pertenecer a una o varias categorías. |
| RN-CAT-03 | Un contenido puede pertenecer a uno o varios géneros. |
| RN-CAT-04 | Una película se maneja como contenido unitario. |
| RN-CAT-05 | Una serie puede tener temporadas y capítulos. |
| RN-CAT-06 | Un contenido puede tener múltiples actores asociados. |
| RN-RES-01 | Una calificación debe asociarse a un perfil activo. |
| RN-RES-02 | Un perfil solo puede tener una calificación vigente por contenido. |
| RN-RES-03 | Si el perfil califica nuevamente el mismo contenido, se actualiza la calificación anterior. |
| RN-RES-04 | El porcentaje global de recomendación se calcula a partir de las calificaciones de la comunidad. |
| RN-RES-05 | El porcentaje global debe actualizarse después de una nueva calificación o modificación. |
| RN-RES-06 | Las estrellas y el pulgar arriba/abajo son variantes del proceso de calificar contenido. |

---
