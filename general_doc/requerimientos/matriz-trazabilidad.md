# Matriz de Trazabilidad — Quetxal TV

**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026

---

## 1. Requerimientos Funcionales vs Casos de Uso

Las columnas representan grupos de casos de uso por módulo. Una `X` indica que el requerimiento está cubierto por al menos un caso de uso de ese módulo.

| ID | Descripción resumida | AUTH | PROF | SUB | FX | CAT | RAT | PB | NT |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Auth Service** |
| RF-AUTH-01 | Registrar cuenta + perfil principal + notificación | X | X | | | | | | X |
| RF-AUTH-02 | Iniciar sesión → JWT | X | | | | | | | |
| RF-AUTH-03 | Cerrar sesión (invalidar JWT) | X | | | | | | | |
| RF-AUTH-04 | Renovar token (RefreshToken) | X | | | | | | | |
| RF-AUTH-05 | Validar token (usado por API Gateway) | X | | | | | | | |
| RF-AUTH-06 | OAuth Login con proveedor externo | X | | | | | | | |
| **Gestión de Perfiles** |
| RF-PROF-01 | Crear perfil adicional (límite por plan) | | X | | | | | | |
| RF-PROF-02 | Listar perfiles de la cuenta | | X | | | | | | |
| RF-PROF-03 | Actualizar nombre / avatar del perfil | | X | | | | | | |
| RF-PROF-04 | Eliminar perfil (no el principal) | | X | | | | | | |
| **Subscription Service** |
| RF-01 | Listar planes disponibles | | | X | X | | | | |
| RF-02 | Suscribirse a un plan (sp_register_subscription) | | | X | | | | | X |
| RF-03 | Consultar suscripción activa (vista vw_current) | | | X | X | | | | |
| RF-04 | Cambiar plan activo | | | X | | | | | |
| RF-05 | Cancelar suscripción activa | | | X | | | | | X |
| RF-06 | Bloquear suscripción duplicada (ALREADY_SUBSCRIBED) | | | X | | | | | |
| RF-07 | Bloquear cambio al mismo plan (SAME_PLAN) | | | X | | | | | |
| RF-08 | Registrar historial en subscription_history | | | X | | | | | |
| RF-09 | Emitir evento al Notification Service al suscribirse | | | X | | | | | X |
| RF-10 | Exponer métodos solo por gRPC | | | X | | | | | |
| **FX Service** |
| RF-11 | Consultar tipo de cambio entre dos divisas | | | | X | | | | |
| RF-12 | Caché Redis con TTL configurable | | | | X | | | | |
| RF-13 | Retornar desde caché si TTL vigente (cache hit) | | | | X | | | | |
| RF-14 | Consultar API externa en cache miss | | | | X | | | | |
| RF-15 | Convertir precio de plan a moneda local | | | X | X | | | | |
| RF-16 | Fallback a API externa si Redis no está disponible | | | | X | | | | |
| RF-17 | Fallback a tabla exchange_rate_fallback en BD | | | | X | | | | |
| RF-18 | Retornar error FX_UNAVAILABLE si no hay fuente | | | | X | | | | |
| RF-19 | RefreshExchangeRateCache manual | | | | X | | | | |
| **Frontend de Suscripción** |
| RF-20 | Pantalla de planes con precio en moneda local | | | X | X | | | | |
| RF-21 | Botón de selección y confirmación de plan | | | X | | | | | |
| RF-22 | Panel de cuenta: ver suscripción, cambiar, cancelar | | | X | | | | | |
| RF-23 | Confirmación visual al suscribirse o cambiar plan | | | X | | | | | |
| RF-24 | Mensajes de error claros y descriptivos | | | X | X | | | | |
| RF-25 | Indicar visualmente precio en moneda base si FX falla | | | | X | | | | |
| **Playback Service** |
| RF-01 (PB) | Registrar progreso (content_id, tipo, minuto) | | | | | | | X | |
| RF-02 (PB) | Almacenar temporada y capítulo para series | | | | | | | X | |
| RF-03 (PB) | Consultar punto de reanudación (GetResumePoint) | | | | | | | X | |
| RF-04 (PB) | Retornar historial reciente ordenado por actividad | | | | | | | X | |
| RF-05 (PB) | Historial aislado por perfil (no mezclado entre perfiles) | | | | | | | X | |
| RF-06 (PB) | Eliminar contenido del historial (ClearHistoryItem) | | | | | | | X | |
| RF-07 (PB) | Upsert en SP (no duplicar registros) | | | | | | | X | |
| **Notification Service** |
| RF-08 (NT) | Enviar correo de bienvenida al registrarse | X | | | | | | | X |
| RF-09 (NT) | Enviar recibo de compra al suscribirse | | | X | | | | | X |
| RF-10 (NT) | Notificar nuevo contenido publicado | | | | | X | | | X |
| RF-11 (NT) | Mantener log de notificaciones (tipo, destinatario, estado) | | | | | | | | X |
| RF-12 (NT) | Trigger de BD para encolar eventos (registro/compra) | | | | | | | | X |
| RF-13 (NT) | Consultar log por gRPC (GetNotificationLog) | | | | | | | | X |
| **Objetos de BD e Integración** |
| RF-14 (BD) | SP sp_save_progress (upsert atómico) | | | | | | | X | |
| RF-15 (BD) | Vista v_continue_watching | | | | | | | X | |
| RF-16 (BD) | Trigger trg_queue_notification | | | | | | | | X |
| RF-17 (BD) | Métodos definidos en .proto / servidor gRPC | X | X | X | X | X | X | X | X |
| RF-18 (BD) | profile_id extraído del JWT (aislamiento por perfil) | X | X | | | | | X | |
| **Catálogo** |
| RF-CAT-01 | Consultar catálogo general | | | | | X | | | |
| RF-CAT-02 | Solo mostrar contenido publicado/disponible | | | | | X | | | |
| RF-CAT-03 | Consultar vista de cartelera optimizada | | | | | X | | | |
| RF-CAT-04 | Mostrar info básica: título, tipo, año, % recomendación | | | | | X | X | | |
| RF-CAT-05 | Buscar contenido por título | | | | | X | | | |
| RF-CAT-06 | Filtrar por categoría | | | | | X | | | |
| RF-CAT-07 | Filtrar por género | | | | | X | | | |
| RF-CAT-08 | Combinar criterios de búsqueda y filtros | | | | | X | | | |
| RF-CAT-09 | Mostrar solo contenido disponible en resultados | | | | | X | | | |
| RF-CAT-10 | Mensaje cuando no hay resultados | | | | | X | | | |
| RF-CAT-11 | Seleccionar contenido para ver detalle | | | | | X | | | |
| RF-CAT-12 | Mostrar ficha técnica del contenido | | | | | X | | | |
| RF-CAT-13 | Ficha: título, descripción, tipo, duración, año, clasificación | | | | | X | | | |
| RF-CAT-14 | Mostrar reparto/actores | | | | | X | | | |
| RF-CAT-15 | Diferenciar películas y series | | | | | X | | | |
| RF-CAT-16 | Series: consultar temporadas y capítulos | | | | | X | | | |
| RF-CAT-17 | Películas: mostrar duración como contenido unitario | | | | | X | | | |
| RF-CAT-18 | Mostrar % recomendación en catálogo, búsqueda y detalle | | | | | X | X | | |
| RF-CAT-19 | Exponer operaciones de catálogo por gRPC + Protobuf | | | | | X | | | |
| RF-CAT-20 | API Gateway como único punto de acceso al microservicio | | | | | X | | | |
| **Reseñas y Calificaciones** |
| RF-RES-01 | Consultar % global de recomendación | | | | | X | X | | |
| RF-RES-02 | Calcular % global desde calificaciones de la comunidad | | | | | | X | | |
| RF-RES-03 | Mostrar % global junto al contenido consultado | | | | | X | X | | |
| RF-RES-04 | Permitir calificar contenido multimedia | | | | | | X | | |
| RF-RES-05 | Calificación por estrellas | | | | | | X | | |
| RF-RES-06 | Calificación por pulgar arriba/abajo | | | | | | X | | |
| RF-RES-07 | Asociar calificación al perfil activo | | X | | | | X | | |
| RF-RES-08 | Validar existencia del contenido antes de calificar | | | | | X | X | | |
| RF-RES-09 | Validar sesión y perfil activo antes de calificar | X | X | | | | X | | |
| RF-RES-10 | Evitar más de una calificación vigente por perfil/contenido | | | | | | X | | |
| RF-RES-11 | Actualizar calificación si ya existe (update) | | | | | | X | | |
| RF-RES-12 | Registrar nueva calificación si no existe (insert) | | | | | | X | | |
| RF-RES-13 | Registrar fecha y hora de creación | | | | | | X | | |
| RF-RES-14 | Registrar fecha y hora de actualización | | | | | | X | | |
| RF-RES-15 | Recalcular % global tras registrar/actualizar calificación | | | | | | X | | |
| RF-RES-16 | Función de BD para calcular % global | | | | | | X | | |
| RF-RES-17 | Retornar confirmación de calificación registrada | | | | | | X | | |
| RF-RES-18 | Mensaje de error ante valor de calificación inválido | | | | | | X | | |
| RF-RES-19 | Exponer operaciones de calificación por gRPC + Protobuf | | | | | | X | | |
| RF-RES-20 | API Gateway como único punto de acceso | | | | | | X | | |

**Leyenda de columnas:** AUTH = UC-AUTH, PROF = UC-PROF, SUB = UC-SUB, FX = UC-FX, CAT = UC-CAT, RAT = UC-RAT, PB = CU-PB, NT = CU-NT

---

## 2. Requerimientos No Funcionales vs Microservicios

Una `X` indica que el RNF aplica directamente al microservicio o componente indicado.

| ID | Atributo | auth-service | catalog-rating | subscription-fx | playback-notification | gateway | frontend |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Auth Service** |
| RNF-AUTH-01 | Rendimiento — ValidateToken < 50 ms | X | | | | X | |
| RNF-AUTH-02 | Rendimiento — Registro < 500 ms | X | | | | | |
| RNF-AUTH-03 | Seguridad — Contraseñas con bcrypt | X | | | | | |
| RNF-AUTH-04 | Seguridad — JWT firmado con clave de entorno | X | | | | | |
| RNF-AUTH-05 | Seguridad — Error genérico ante credenciales inválidas | X | | | | | |
| RNF-AUTH-06 | Seguridad — Sin puertos gRPC expuestos al exterior | X | | | | X | |
| RNF-AUTH-07 | Disponibilidad — Uptime >= 99% | X | | | | | |
| RNF-AUTH-08 | Mantenibilidad — Arquitectura por capas | X | | | | | |
| RNF-AUTH-09 | Portabilidad — Dockerfile por componente | X | | | | | |
| RNF-AUTH-10 | Trazabilidad — Log de intentos de login fallidos | X | | | | | |
| **Subscription & FX Service** |
| RNF-01 | Rendimiento — ListPlans < 300 ms | | | X | | | |
| RNF-02 | Rendimiento — FX cache hit < 100 ms | | | X | | | |
| RNF-03 | Rendimiento — FX cache miss < 2000 ms | | | X | | | |
| RNF-04 | Disponibilidad — Uptime >= 99% | | | X | | | |
| RNF-05 | Seguridad — Sin endpoints gRPC directos al exterior | | | X | | X | |
| RNF-06 | Seguridad — Credenciales en variables de entorno | | | X | | | |
| RNF-07 | Escalabilidad — Contenedor stateless y replicable | | | X | | | |
| RNF-08 | Mantenibilidad — Principios SOLID | | | X | | | |
| RNF-09 | Portabilidad — Docker Compose local y cloud | | | X | | | |
| RNF-10 | Confiabilidad — Degradación controlada ante fallos externos | | | X | | | |
| RNF-11 | Trazabilidad — Historial en subscription_history | | | X | | | |
| RNF-12 | Usabilidad — Pantalla de planes carga < 3 s | | | X | | | X |
| **Playback & Notification Service** |
| RNF-PE-01 | Rendimiento — SaveProgress < 300 ms p95 | | | | X | | |
| RNF-PE-02 | Rendimiento — GetRecentPlayback < 500 ms p95 | | | | X | | |
| RNF-PE-03 | Rendimiento — Envío de notificación < 2 s | | | | X | | |
| RNF-RE-01 | Disponibilidad — Uptime >= 99% en GCP | | | | X | | |
| RNF-RE-02 | Confiabilidad — Fallo de correo no interrumpe flujo principal | | | | X | | |
| RNF-RE-03 | Integridad — SP transaccional (ACID) | | | | X | | |
| RNF-SE-01 | Seguridad — profile_id solo desde JWT (no arbitrario) | | | | X | X | |
| RNF-SE-02 | Seguridad — Credenciales en variables de entorno | | | | X | | |
| RNF-SE-03 | Seguridad — Sin puertos HTTP públicos | | | | X | X | |
| RNF-MN-01 | Mantenibilidad — Principios SOLID | | | | X | | |
| RNF-MN-02 | Mantenibilidad — 100% cambios por PR | | | | X | | |
| RNF-MN-03 | Documentación — 100% entregables documentados | | | | X | | |
| RNF-PO-01 | Portabilidad — Dockerfile por componente | | | | X | | |
| RNF-PO-02 | Portabilidad — Docker Compose local y cloud | | | | X | | |
| **Catálogo & Calificaciones** |
| RNF-CAT-01 | Rendimiento — Catálogo < 2 s | | X | | | | |
| RNF-CAT-02 | Rendimiento — Búsqueda < 2 s | | X | | | | |
| RNF-CAT-03 | Rendimiento — Filtros < 2 s | | X | | | | |
| RNF-CAT-04 | Rendimiento — Detalle < 2 s | | X | | | | |
| RNF-CAT-05 | Disponibilidad — Disponible en GCP durante evaluación | | X | | | | |
| RNF-CAT-06 | Disponibilidad — Levantamiento local con Docker Compose | | X | | | | |
| RNF-CAT-07 | Comunicación interna — gRPC + Protobuf | | X | | | | |
| RNF-CAT-08 | Seguridad — Toda solicitud pasa por API Gateway | | X | | | X | |
| RNF-CAT-09 | Persistencia — Base de datos independiente por microservicio | | X | | | | |
| RNF-CAT-10 | Optimización — Uso de vista de BD para cartelera | | X | | | | |
| RNF-CAT-11 | Integridad — Sin contenido no disponible en respuestas | | X | | | | |
| RNF-CAT-12 | Paginación — Catálogo y búsqueda con paginación | | X | | | | |
| RNF-CAT-13 | Mantenibilidad — Separación por capas | | X | | | | |
| RNF-CAT-14 | Seguridad — Secretos en variables de entorno | | X | | | | |
| RNF-CAT-15 | Portabilidad — Contenedores Docker | | X | | | | |
| RNF-CAT-16 | Despliegue — Docker Compose cloud | | X | | | | |
| RNF-CAT-17 | Despliegue — Docker Compose local | | X | | | | |
| RNF-CAT-18 | Documentación — Cada operación documentada | | X | | | | |
| RNF-CAT-19 | Tolerancia — Respuesta controlada ante error de BD | | X | | | | |
| RNF-CAT-20 | Compatibilidad políglota — Protobuf desde TS/Go/Python | | X | | | | |
| RNF-RES-01 | Rendimiento — Calificación < 2 s | | X | | | | |
| RNF-RES-02 | Rendimiento — Cálculo % recomendación < 1 s | | X | | | | |
| RNF-RES-03 | Consistencia — Una calificación vigente por perfil/contenido | | X | | | | |
| RNF-RES-04 | Integridad referencial — No calificar contenido inexistente | | X | | | | |
| RNF-RES-05 | Validación — Perfil activo validado | | X | | | | |
| RNF-RES-06 | Tolerancia — Rechazo sin cambios si falla validación de perfil | | X | | | | |
| RNF-RES-07 | Persistencia — Operación transaccional consistente | | X | | | | |
| RNF-RES-08 | Auditoría — Registro por trigger o equivalente | | X | | | | |
| RNF-RES-09 | Actualización — % global actualizado tras cada cambio | | X | | | | |
| RNF-RES-10 | Seguridad — Calificaciones solo por API Gateway | | X | | | X | |
| RNF-RES-11 | Comunicación — gRPC + Protobuf | | X | | | | |
| RNF-RES-12 | Validación — Estrellas en rango 1–5 | | X | | | | |
| RNF-RES-13 | Validación — Pulgar: solo positivo o negativo | | X | | | | |
| RNF-RES-14 | Manejo de errores — Error claro sin persistencia | | X | | | | |
| RNF-RES-15 | Separación — Lógica de calificación separada del catálogo | | X | | | | |
| RNF-RES-16 | Persistencia — % global como función de BD | | X | | | | |
| RNF-RES-17 | Escalabilidad — Sin cambios en contrato externo | | X | | | | |
| RNF-RES-18 | Trazabilidad — Fechas de creación y actualización | | X | | | | |
| RNF-RES-19 | Documentación — Variantes documentadas en casos de uso | | X | | | | |
| RNF-RES-20 | Compatibilidad — % global agrega calificaciones multiusuario | | X | | | | |

---

## 3. Resumen de cobertura por microservicio

| Microservicio | RFs cubiertos | RNFs cubiertos |
|---|:---:|:---:|
| auth-service | RF-AUTH-01 a RF-AUTH-06, RF-PROF-01 a RF-PROF-04, RF-17(BD), RF-18(BD) | RNF-AUTH-01 a RNF-AUTH-10 |
| catalog-rating-service | RF-CAT-01 a RF-CAT-20, RF-RES-01 a RF-RES-20 | RNF-CAT-01 a RNF-RES-20 |
| subscription-fx-service | RF-01 a RF-25 | RNF-01 a RNF-12 |
| playback-notification-service | RF-01(PB) a RF-18(BD) | RNF-PE-01 a RNF-PO-02 |
| gateway | RF-17(BD), RF-18(BD) | RNF-AUTH-06, RNF-SE-01, RNF-SE-03 |
| frontend | RF-20 a RF-25 | RNF-12 (usabilidad) |

---

**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026
