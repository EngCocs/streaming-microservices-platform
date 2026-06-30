# Principios SOLID — Ejemplos del Proyecto

---

## S — Single Responsibility Principle
> *Una clase debe tener una sola razon para cambiar.*

### Ejemplo 1 — `AuthService` solo autentica

**Archivo:** `auth_service/src/auth/auth.service.ts`

![SRP Ejemplo 1 — AuthService](imagesSOLID/Screenshot%202026-06-30%20030823.png)

**Por que aplica SRP:**
`AuthService` tiene una sola responsabilidad: gestionar el ciclo de vida de la
autenticacion. No toca la base de datos directamente, no formatea correos, no define
rutas HTTP. Si cambia la logica de negocio de autenticacion, solo este archivo cambia.
El acceso a datos lo delega a `AccountRepository` y `SessionRepository`.

---

### Ejemplo 2 — `NotificationService` solo gestiona eventos en BD

**Archivo:** `playback_notification_service/service_notification/backend/src/notification/notification.service.ts`

![SRP Ejemplo 2 — NotificationService](imagesSOLID/Screenshot%202026-06-30%20030859.png)

**Por que aplica SRP:**
`NotificationService` tiene una unica responsabilidad: leer y escribir el estado de los
eventos de notificacion en la base de datos. No sabe como enviar correos, eso lo hace
`MailService`. No sabe como procesar la cola, eso lo hace `EventProcessorService`.
Cada clase tiene su propia razon para cambiar.

---

### Ejemplo 3 — `AdminRoute` solo protege rutas administrativas

**Donde se aplico:** `frontend/src/components/AdminRoute.tsx`, componente `AdminRoute`.

![SRP Ejemplo 3 — AdminRoute](imagesSOLID/Screenshot%202026-06-30%20030932.png)

**Como se aplico:**
La validacion de acceso al panel se dejo en un componente dedicado. Este componente solo
revisa si existe sesion activa y si la cuenta tiene rol `admin`; si la condicion no se
cumple, redirige al usuario antes de cargar las rutas internas.

**Por que se aplico:**
Se evita mezclar control de acceso con la pantalla del catalogo. Esto mejora la cohesion
del frontend: si cambia la regla de autorizacion, se modifica `AdminRoute`; si cambia el
formulario o el listado, se modifica `AdminCatalogPage`.

---

### Ejemplo 4 — `RecommendationService` solo calcula recomendaciones (*NUEVO*)

**Archivo:** `catalog_rating_service/app/domain/recommendation_service.py`

![SRP Ejemplo 4 — RecommendationService](imagesSOLID/Screenshot%202026-06-30%20031002.png)

**Como se aplico:**
`RecommendationService` se encarga solamente de la logica del algoritmo: validar la
entrada, construir los pesos por genero/categoria, calcular puntajes y filtrar los
resultados.

**Por que se aplico:**
El servicio no define rutas HTTP, no arma respuestas del frontend y no escribe SQL
directamente. Las consultas quedan en `CatalogRepository`, el transporte gRPC queda en
`grpc_server.py` y el gateway solo expone el endpoint. Asi cada parte cambia por una
razon distinta.

---

## O — Open/Closed Principle
> *El software debe estar abierto para extension, pero cerrado para modificacion.*

### Ejemplo 1 — `SORT_ORDER_SQL` en `CatalogRepository`

**Archivo:** `catalog_rating_service/app/repositories/catalog_repository.py`

![OCP Ejemplo 1 — SORT_ORDER_SQL](imagesSOLID/Screenshot%202026-06-30%20031045.png)

**Por que aplica OCP:**
Para agregar un nuevo criterio de ordenamiento (por ejemplo `RATING_ASC`) basta con
agregar una clave al diccionario `SORT_ORDER_SQL`. El metodo `list_catalog` y la logica
de consulta SQL no necesitan modificarse. El comportamiento se *extiende* sin
*modificar* el codigo existente.

---

### Ejemplo 2 — `AccountRepository` extiende capacidades sin tocar `AuthService`

**Archivo:** `auth_service/src/auth/repositories/account.repository.ts`

![OCP Ejemplo 2 — AccountRepository](imagesSOLID/Screenshot%202026-06-30%20031114.png)

**Por que aplica OCP:**
`AuthService` depende de la interfaz publica de `AccountRepository`. Si se necesita
agregar un nuevo metodo de busqueda (por ejemplo `findByPhoneNumber`), se extiende
`AccountRepository` sin modificar `AuthService`. El servicio de negocio permanece
*cerrado* a cambios mientras el repositorio queda *abierto* para nuevas capacidades.

---

### Ejemplo 3 — Payload admin acepta nuevas relaciones sin cambiar endpoints

**Donde se aplico:** `gateway/src/catalog/catalog.controller.ts`, metodo privado
`adminContentPayload` de `CatalogController`.

![OCP Ejemplo 3 — adminContentPayload](imagesSOLID/Screenshot%202026-06-30%20031152.png)

**Como se aplico:**
La conversion del body HTTP al contrato gRPC administrativo se centralizo en
`adminContentPayload`. Los endpoints de crear y editar reutilizan ese metodo en lugar de
duplicar la preparacion del payload.

**Por que se aplico:**
Cuando se agregan campos nuevos al contenido, como `cast`, `seasons`, `posterUrl` o
`videoUrl`, el cambio se concentra en una sola funcion. Esto reduce duplicacion y baja el
riesgo de que crear y editar terminen enviando contratos distintos.

---

### Ejemplo 4 — `PlanGuard` permite agregar reglas de plan por metadata (*NUEVO*)

**Archivo:** `gateway/src/common/plan.guard.ts`

![OCP Ejemplo 4 — PlanGuard](imagesSOLID/Screenshot%202026-06-30%20031250.png)

**Como se aplico:**
La regla de plan no queda escrita dentro de cada endpoint. El endpoint solo declara que
planes acepta usando `@RequirePlan(...)`, y `PlanGuard` lee esa configuracion antes de
permitir la peticion.

**Por que se aplico:**
Si despues se agrega una nueva ruta que requiere `STANDARD` o `PREMIUM`, no hay que
modificar la logica interna del guard. Solo se agrega la metadata al endpoint. El guard se
mantiene cerrado a cambios y las reglas se extienden desde los decoradores.

---

## L — Liskov Substitution Principle
> *Los subtipos deben poder sustituir a su tipo base sin alterar el comportamiento.*

### Ejemplo 1 — Jerarquia de errores sustituibles en `catalog_rating_service`

**Archivo:** `catalog_rating_service/app/utils/errors.py`

![LSP Ejemplo 1 — jerarquia de errores](imagesSOLID/Screenshot%202026-06-30%20031305.png)

**Por que aplica LSP:**
`ValidationError`, `NotFoundError` y `UnauthenticatedError` heredan de `ServiceError`
y mantienen exactamente su contrato: tienen atributo `message` y se comportan como
excepciones. Cualquier codigo que espere un `ServiceError` puede recibir cualquiera de
los subtipos sin romper.

---

### Ejemplo 2 — `_abort()` trata todos los subtipos como `ServiceError`

**Archivo:** `catalog_rating_service/app/grpc_server.py` (linea 245)

![LSP Ejemplo 2 — _abort()](imagesSOLID/Screenshot%202026-06-30%20031334.png)

**Por que aplica LSP:**
La funcion `_abort` recibe cualquier subtipo de `ServiceError` y accede a `.message`
sin importar cual sea el tipo concreto. Cada subtipo puede sustituir a `ServiceError`
de forma transparente; el llamador no necesita conocer la subclase especifica para
extraer el mensaje y abortar la llamada gRPC correctamente.

---

### Ejemplo 3 — Los guards de NestJS son sustituibles como `CanActivate`

**Donde se aplico:** `gateway/src/common/auth.guard.ts`, clases `AdminGuard` y
`JwtAuthGuard`.

![LSP Ejemplo 3 — guards CanActivate](imagesSOLID/Screenshot%202026-06-30%20031352.png)

**Como se aplico:**
Ambos guards implementan el contrato `CanActivate`. `JwtAuthGuard` valida autenticacion y
llena `request.user`; `AdminGuard` valida el rol, pero los dos son consumidos por NestJS
de la misma forma mediante `@UseGuards(...)`.

**Por que se aplico:**
El controlador no necesita conocer los detalles internos de cada guard. Mientras cumplan
el contrato de `CanActivate`, pueden combinarse o reemplazarse sin cambiar la estructura
de los endpoints protegidos.

---

### Ejemplo 4 — Interceptor gRPC sustituible como `NestInterceptor` (*NUEVO*)

**Archivo:** `playback_notification_service/service_playback/backend/src/playback/grpc-business-rules.interceptor.ts`

![LSP Ejemplo 4 — GrpcBusinessRulesInterceptor](imagesSOLID/Screenshot%202026-06-30%20031415.png)

**Como se aplico:**
`GrpcBusinessRulesInterceptor` cumple el contrato de `NestInterceptor`: recibe el
contexto, valida la peticion y luego continua con `next.handle()` si todo esta correcto.

**Por que se aplico:**
NestJS puede usar este interceptor igual que cualquier otro interceptor del framework. Si
se reemplaza por otro interceptor que implemente el mismo contrato, el flujo gRPC no tiene
que cambiar. La regla de control parental queda conectada al mecanismo estandar de NestJS.

---

## I — Interface Segregation Principle
> *Los clientes no deben depender de interfaces que no usan.*

### Ejemplo 1 — Interfaces de solicitud separadas por operacion

**Archivo:** `auth_service/src/auth/interfaces/auth-grpc.interface.ts`

![ISP Ejemplo 1 — interfaces de solicitud parte 1](imagesSOLID/Screenshot%202026-06-30%20031441.png)

![ISP Ejemplo 1 — interfaces de solicitud parte 2](imagesSOLID/Screenshot%202026-06-30%20031543.png)

**Por que aplica ISP:**
Cada operacion tiene su propia interfaz minima. El handler de `logout` solo recibe
`LogoutRequest` con un campo; no esta obligado a lidiar con `password`, `oauthId` u
otros campos que nunca necesita. Si se hubiera definido un unico `AuthRequest` con todos
los campos opcionales, cada operacion dependeria de una interfaz que mayormente no usa.

---

### Ejemplo 2 — Respuestas separadas por caso de uso

**Archivo:** `auth_service/src/auth/interfaces/auth-response.interface.ts`

![ISP Ejemplo 2 — respuestas separadas por caso de uso](imagesSOLID/image1.png)

**Por que aplica ISP:**
El gateway que valida un token solo necesita `ValidateTokenResponse` (5 campos). El
handler de logout solo necesita `LogoutResponse` (2 campos). Ninguno de los dos depende
de `AuthResponse` con sus tokens y perfil. Cada cliente consume exactamente la interfaz
que le corresponde, nada mas.

---

### Ejemplo 3 — Tipos admin separados para listar, enviar payload y eliminar

**Donde se aplico:** `frontend/src/api/adminCatalog.ts`, interfaces
`ListAdminContentParams`, `AdminContentResponse` y `DeleteContentResponse`.

![ISP Ejemplo 3 — tipos admin separados](imagesSOLID/Screenshot%202026-06-30%20031612.png)

**Como se aplico:**
Se definieron interfaces diferentes segun la operacion. El listado usa una interfaz de
filtros, las operaciones que devuelven contenido usan `AdminContentResponse` y la
eliminacion usa una respuesta reducida con `success` y `message`.

**Por que se aplico:**
Cada funcion del cliente HTTP trabaja solo con los datos que necesita. Esto mantiene los
tipos mas claros y evita depender de una interfaz grande con campos opcionales que no
aplican para todas las operaciones.

---

### Ejemplo 4 — Contrato gRPC pequeno para recomendaciones personalizadas (*NUEVO*)

**Archivo:** `catalog_rating_service/proto/catalog_rating.proto`

![ISP Ejemplo 4 — PersonalizedRecommendationsRequest](imagesSOLID/Screenshot%202026-06-30%20031755.png)

**Como se aplico:**
El metodo de recomendaciones recibe solo los datos que necesita: perfil, contenidos
recientes y limite. No usa una solicitud grande de catalogo ni mezcla filtros de busqueda,
datos administrativos o campos de calificacion.

**Por que se aplico:**
El cliente que pide **"Recomendados para ti"** no queda obligado a llenar campos que no
tienen relacion con esta operacion. Esto deja el contrato mas claro y reduce errores al
consumir el metodo gRPC desde el gateway.

---

## D — Dependency Inversion Principle
> *Los modulos de alto nivel no deben depender de los de bajo nivel; ambos deben
> depender de abstracciones.*

### Ejemplo 1 — `SubscriptionService` en Go recibe sus dependencias inyectadas

**Archivo:** `subscription-fx-service/internal/service/subscription_service.go`

![DIP Ejemplo 1 — SubscriptionService Go](imagesSOLID/Screenshot%202026-06-30%20031957.png)

**Por que aplica DIP:**
`SubscriptionService` no crea sus dependencias con `new(...)` internamente. Los
repositorios y `FXService` se construyen fuera y se pasan al constructor. El modulo de
alto nivel (logica de negocio) no depende del modulo de bajo nivel (SQL, Redis); ambos
dependen del contrato que expone cada repositorio. Cambiar la implementacion del
repositorio no requiere tocar `SubscriptionService`.

---

### Ejemplo 2 — `EventProcessorService` inyecta servicios via NestJS DI

**Archivo:** `playback_notification_service/service_notification/backend/src/notification/event-processor.service.ts`

![DIP Ejemplo 2 — EventProcessorService](imagesSOLID/Screenshot%202026-06-30%20031909.png)

**Por que aplica DIP:**
`EventProcessorService` no sabe ni le importa como se envian los correos ni como se
accede a la BD. Depende de las abstracciones `NotificationService` y `MailService` que
NestJS inyecta en el constructor. Si manana se reemplaza `Nodemailer` por otro proveedor
de correo, solo cambia `MailService`; el procesador de eventos no se toca.

---

### Ejemplo 3 — `CatalogService` recibe el repositorio por constructor

**Donde se aplico:** `catalog_rating_service/app/domain/catalog_service.py`, clase
`CatalogService`.

![DIP Ejemplo 3 — CatalogService recibe repositorio por constructor](imagesSOLID/image.png)

**Como se aplico:**
`CatalogService` recibe el repositorio en el constructor. Si no se envia uno, utiliza
`CatalogRepository` como implementacion por defecto. La validacion del dominio queda en
el servicio y las consultas SQL quedan en el repositorio.

**Por que se aplico:**
La logica de negocio no queda amarrada directamente a la base de datos. Esto mejora el
desacoplamiento y facilita pruebas o cambios futuros en la capa de persistencia sin
reescribir las validaciones del catalogo.

---

### Ejemplo 4 — `RecommendationService` recibe el repositorio por constructor (*NUEVO*)

**Archivo:** `catalog_rating_service/app/domain/recommendation_service.py`

![DIP Ejemplo 4 — RecommendationService inyeccion por constructor](imagesSOLID/Screenshot%202026-06-30%20031002.png)

**Como se aplico:**
El servicio de recomendaciones no crea obligatoriamente su dependencia interna. Puede
recibir un repositorio desde afuera o usar `CatalogRepository` como implementacion por
defecto.

**Por que se aplico:**
La logica del algoritmo queda separada de la forma en que se consultan los datos. Esto
permite probar el algoritmo con un repositorio falso, como se hace en
`catalog_rating_service/tests/test_recommendation_service.py`, sin depender de una base de
datos real para validar los pesos, filtros y ordenamiento.

---

