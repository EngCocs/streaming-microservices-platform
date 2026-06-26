# Principios SOLID — Ejemplos del Proyecto

---

## S — Single Responsibility Principle
> *Una clase debe tener una sola razon para cambiar.*

### Ejemplo 1 — `AuthService` solo autentica

**Archivo:** `auth_service/src/auth/auth.service.ts`

```typescript
@Injectable()
export class AuthService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(request: RegisterRequest): Promise<AuthResponse> { ... }
  async login(request: LoginRequest): Promise<AuthResponse> { ... }
  async logout(request: LogoutRequest): Promise<LogoutResponse> { ... }
  async refreshToken(request: RefreshTokenRequest): Promise<AuthResponse> { ... }
  async validateToken(request: ValidateTokenRequest): Promise<ValidateTokenResponse> { ... }
  async oauthLogin(request: OAuthLoginRequest): Promise<AuthResponse> { ... }
}
```

**Por que aplica SRP:**
`AuthService` tiene una sola responsabilidad: gestionar el ciclo de vida de la
autenticacion. No toca la base de datos directamente, no formatea correos, no define
rutas HTTP. Si cambia la logica de negocio de autenticacion, solo este archivo cambia.
El acceso a datos lo delega a `AccountRepository` y `SessionRepository`.

---

### Ejemplo 2 — `NotificationService` solo gestiona eventos en BD

**Archivo:** `playback_notification_service/service_notification/backend/src/notification/notification.service.ts`

```typescript
@Injectable()
export class NotificationService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async insertIncomingEvent(
    eventType: string,
    userId: number,
    email: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO incoming_events (event_type, user_id, email, payload)
       VALUES ($1, $2, $3, $4)`,
      [eventType, userId, email, JSON.stringify(payload)],
    );
  }

  async getPendingEvents(limit = 50) { ... }
  async markSent(eventId: number): Promise<void> { ... }
  async markFailed(eventId: number, errorDetail: string): Promise<void> { ... }
  async getLog(filters: { email?: string; eventType?: string; status?: string }) { ... }
}
```

**Por que aplica SRP:**
`NotificationService` tiene una unica responsabilidad: leer y escribir el estado de los
eventos de notificacion en la base de datos. No sabe como enviar correos, eso lo hace
`MailService`. No sabe como procesar la cola, eso lo hace `EventProcessorService`.
Cada clase tiene su propia razon para cambiar.

---

### Ejemplo 3 — `AdminRoute` solo protege rutas administrativas

**Donde se aplico:** `frontend/src/components/AdminRoute.tsx`, componente `AdminRoute`.

```tsx
export default function AdminRoute() {
  const { isAuthenticated, account } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (account?.role !== 'admin') {
    return <Navigate to="/browse" replace />
  }

  return <Outlet />
}
```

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

```python
class RecommendationService:
    def get_personalized_recommendations(
        self,
        profile_id: str,
        recent_content_ids: list[str] | None,
        limit: int | None,
    ) -> dict:
        recent_ids = self._validate_recent_content_ids(recent_content_ids or [])
        recent_items = self.catalog_repository.list_contents_by_ids(recent_ids)
        rated_items = self.catalog_repository.list_profile_rated_content(profile_id)
        candidates = self.catalog_repository.list_recommendation_candidates()
        # calcula pesos, puntajes y devuelve recomendaciones
```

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

```python
SORT_ORDER_SQL = {
    "TITLE_ASC":           "title ASC",
    "TITLE_DESC":          "title DESC",
    "RELEASE_YEAR_DESC":   "release_year DESC NULLS LAST, title ASC",
    "RECOMMENDATION_DESC": "recommendation_percentage DESC, title ASC",
}

class CatalogRepository:
    def list_catalog(self, page: int, page_size: int, sort_order: str) -> dict:
        order_by = SORT_ORDER_SQL.get(sort_order, SORT_ORDER_SQL["TITLE_ASC"])
        return self._query_catalog(
            where_clauses=[],
            params=[],
            page=page,
            page_size=page_size,
            order_by=order_by,
        )
```

**Por que aplica OCP:**
Para agregar un nuevo criterio de ordenamiento (por ejemplo `RATING_ASC`) basta con
agregar una clave al diccionario `SORT_ORDER_SQL`. El metodo `list_catalog` y la logica
de consulta SQL no necesitan modificarse. El comportamiento se *extiende* sin
*modificar* el codigo existente.

---

### Ejemplo 2 — `AccountRepository` extiende capacidades sin tocar `AuthService`

**Archivo:** `auth_service/src/auth/repositories/account.repository.ts`

```typescript
@Injectable()
export class AccountRepository {
  constructor(
    @InjectRepository(Account)
    private readonly repository: Repository<Account>,
    private readonly dataSource: DataSource,
  ) {}

  findByEmail(email: string): Promise<Account | null> {
    return this.repository.findOne({ where: { email: email.toLowerCase() } });
  }

  findById(id: string): Promise<Account | null> {
    return this.repository.findOne({ where: { id } });
  }

  findByOAuth(provider: string, oauthId: string): Promise<Account | null> {
    return this.repository.findOne({
      where: { oauthProvider: provider, oauthId },
    });
  }

  async createWithDefaultProfile(
    input: CreateAccountWithDefaultProfileInput,
  ): Promise<AccountWithDefaultProfile> {
    return this.dataSource.transaction(async (manager) => {
      // crea cuenta y perfil en una sola transaccion
    });
  }
}
```

**Por que aplica OCP:**
`AuthService` depende de la interfaz publica de `AccountRepository`. Si se necesita
agregar un nuevo metodo de busqueda (por ejemplo `findByPhoneNumber`), se extiende
`AccountRepository` sin modificar `AuthService`. El servicio de negocio permanece
*cerrado* a cambios mientras el repositorio queda *abierto* para nuevas capacidades.

---

### Ejemplo 3 — Payload admin acepta nuevas relaciones sin cambiar endpoints

**Donde se aplico:** `gateway/src/catalog/catalog.controller.ts`, metodo privado
`adminContentPayload` de `CatalogController`.

```typescript
private adminContentPayload(body: any) {
  return {
    title: body.title ?? '',
    slug: body.slug ?? '',
    description: body.description ?? '',
    contentType: this.contentType(body.contentType ?? body.content_type),
    releaseYear: this.optionalNumber(body.releaseYear ?? body.release_year),
    durationMinutes: this.optionalNumber(body.durationMinutes ?? body.duration_minutes),
    ageRating: body.ageRating ?? body.age_rating ?? '',
    posterUrl: body.posterUrl ?? body.poster_url ?? '',
    videoUrl: body.videoUrl ?? body.video_url ?? '',
    status: this.contentStatus(body.status),
    publishedAt: body.publishedAt ?? body.published_at ?? '',
    categories: this.stringList(body.categories),
    genres: this.stringList(body.genres),
    cast: this.castList(body.cast),
    seasons: this.seasonList(body.seasons),
  };
}
```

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

```typescript
export const REQUIRED_PLANS_KEY = 'requiredPlans';
export type SubscriptionPlan = 'BASIC' | 'STANDARD' | 'PREMIUM';

export const RequirePlan = (...plans: SubscriptionPlan[]) =>
  SetMetadata(REQUIRED_PLANS_KEY, plans);

@Injectable()
export class PlanGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPlans = this.reflector.getAllAndOverride<SubscriptionPlan[]>(
      REQUIRED_PLANS_KEY,
      [context.getHandler(), context.getClass()],
    );
    // valida el plan actual contra requiredPlans
  }
}
```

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

```python
class ServiceError(Exception):
    """Base exception for controlled service errors."""
    grpc_status_code = None

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class ValidationError(ServiceError):
    pass


class NotFoundError(ServiceError):
    pass


class UnauthenticatedError(ServiceError):
    pass
```

**Por que aplica LSP:**
`ValidationError`, `NotFoundError` y `UnauthenticatedError` heredan de `ServiceError`
y mantienen exactamente su contrato: tienen atributo `message` y se comportan como
excepciones. Cualquier codigo que espere un `ServiceError` puede recibir cualquiera de
los subtipos sin romper.

---

### Ejemplo 2 — `_abort()` trata todos los subtipos como `ServiceError`

**Archivo:** `catalog_rating_service/app/grpc_server.py` (linea 245)

```python
def _abort(context, exc: Exception):
    if isinstance(exc, ValidationError):
        context.abort(grpc.StatusCode.INVALID_ARGUMENT, exc.message)
    if isinstance(exc, UnauthenticatedError):
        context.abort(grpc.StatusCode.UNAUTHENTICATED, exc.message)
    if isinstance(exc, NotFoundError):
        context.abort(grpc.StatusCode.NOT_FOUND, exc.message)
    if isinstance(exc, ServiceError):
        context.abort(grpc.StatusCode.INVALID_ARGUMENT, exc.message)
    context.abort(grpc.StatusCode.INTERNAL, "Internal server error.")
```

**Por que aplica LSP:**
La funcion `_abort` recibe cualquier subtipo de `ServiceError` y accede a `.message`
sin importar cual sea el tipo concreto. Cada subtipo puede sustituir a `ServiceError`
de forma transparente; el llamador no necesita conocer la subclase especifica para
extraer el mensaje y abortar la llamada gRPC correctamente.

---

### Ejemplo 3 — Los guards de NestJS son sustituibles como `CanActivate`

**Donde se aplico:** `gateway/src/common/auth.guard.ts`, clases `AdminGuard` y
`JwtAuthGuard`.

```typescript
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const role = request.user?.role;

    if (role !== 'admin') {
      throw new ForbiddenException('Admin role is required');
    }

    return true;
  }
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // valida JWT y llena request.user
    return true;
  }
}
```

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

```typescript
@Injectable()
export class GrpcBusinessRulesInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const data = context.switchToRpc().getData<Record<string, unknown>>();

    if (this.isSaveProgress(data)) {
      this.requireAuthorizedPlaybackContext(data);
      this.enforceParentalPolicy(data);
    }

    return next.handle();
  }
}
```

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

```typescript
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
  deviceInfo?: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface ValidateTokenRequest {
  accessToken: string;
}

export interface OAuthLoginRequest {
  provider: string;
  oauthId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  ipAddress?: string;
  userAgent?: string;
}
```

**Por que aplica ISP:**
Cada operacion tiene su propia interfaz minima. El handler de `logout` solo recibe
`LogoutRequest` con un campo; no esta obligado a lidiar con `password`, `oauthId` u
otros campos que nunca necesita. Si se hubiera definido un unico `AuthRequest` con todos
los campos opcionales, cada operacion dependeria de una interfaz que mayormente no usa.

---

### Ejemplo 2 — Respuestas separadas por caso de uso

**Archivo:** `auth_service/src/auth/interfaces/auth-response.interface.ts`

```typescript
export interface AccountDTO {
  id: string;
  email: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface ProfileDTO {
  id: string;
  accountId: string;
  name: string;
  avatarUrl: string;
  isDefault: boolean;
  createdAt: string;
  active: boolean;
}

export interface AuthResponse {
  account: AccountDTO;
  defaultProfile: ProfileDTO;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface ValidateTokenResponse {
  valid: boolean;
  accountId: string;
  email: string;
  jwtId: string;
  expiresAt: number;
}
```

**Por que aplica ISP:**
El gateway que valida un token solo necesita `ValidateTokenResponse` (5 campos). El
handler de logout solo necesita `LogoutResponse` (2 campos). Ninguno de los dos depende
de `AuthResponse` con sus tokens y perfil. Cada cliente consume exactamente la interfaz
que le corresponde, nada mas.

---

### Ejemplo 3 — Tipos admin separados para listar, enviar payload y eliminar

**Donde se aplico:** `frontend/src/api/adminCatalog.ts`, interfaces
`ListAdminContentParams`, `AdminContentResponse` y `DeleteContentResponse`.

```typescript
export interface ListAdminContentParams {
  page?: number
  pageSize?: number
  q?: string
  status?: AdminContentStatus | ''
  contentType?: number | ''
}

export interface AdminContentResponse {
  content: AdminContentItem
}

export interface DeleteContentResponse {
  success: boolean
  message: string
}
```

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

```proto
message PersonalizedRecommendationsRequest {
  string profile_id = 1;
  repeated string recent_content_ids = 2;
  int32 limit = 3;
}

message PersonalizedRecommendationsResponse {
  repeated CatalogItem items = 1;
}
```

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

```go
type SubscriptionService struct {
    subRepo  *repository.SubscriptionRepository
    planRepo *repository.PlanRepository
    fxSvc    *FXService
}

func NewSubscriptionService(
    subRepo  *repository.SubscriptionRepository,
    planRepo *repository.PlanRepository,
    fxSvc    *FXService,
) *SubscriptionService {
    return &SubscriptionService{
        subRepo:  subRepo,
        planRepo: planRepo,
        fxSvc:    fxSvc,
    }
}

func (s *SubscriptionService) GetPlans(
    ctx context.Context, currencyCode string,
) ([]repository.Plan, float64, bool, error) {
    plans, err := s.planRepo.GetAllActive(ctx) // usa la abstraccion inyectada
    // ...
}
```

**Por que aplica DIP:**
`SubscriptionService` no crea sus dependencias con `new(...)` internamente. Los
repositorios y `FXService` se construyen fuera y se pasan al constructor. El modulo de
alto nivel (logica de negocio) no depende del modulo de bajo nivel (SQL, Redis); ambos
dependen del contrato que expone cada repositorio. Cambiar la implementacion del
repositorio no requiere tocar `SubscriptionService`.

---

### Ejemplo 2 — `EventProcessorService` inyecta servicios via NestJS DI

**Archivo:** `playback_notification_service/service_notification/backend/src/notification/event-processor.service.ts`

```typescript
@Injectable()
export class EventProcessorService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  constructor(
    private readonly notificationService: NotificationService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  private async dispatch(event: any) {
    switch (event.event_type) {
      case 'registro':
        await this.mailService.sendRegistrationEmail(
          event.email,
          payload.name ?? '',
        );
        break;

      case 'compra':
        await this.mailService.sendReceiptEmail(
          event.email,
          payload.plan_name ?? '',
          payload.amount ?? 0,
          payload.currency ?? '',
          payload.date ?? '',
        );
        break;

      case 'nuevo_contenido':
        for (const recipient of payload.recipients ?? []) {
          await this.mailService.sendNewContentEmail(
            recipient,
            payload.title ?? '',
            payload.description ?? '',
          );
        }
        break;
    }
  }
}
```

**Por que aplica DIP:**
`EventProcessorService` no sabe ni le importa como se envian los correos ni como se
accede a la BD. Depende de las abstracciones `NotificationService` y `MailService` que
NestJS inyecta en el constructor. Si manana se reemplaza `Nodemailer` por otro proveedor
de correo, solo cambia `MailService`; el procesador de eventos no se toca.

---

### Ejemplo 3 — `CatalogService` recibe el repositorio por constructor

**Donde se aplico:** `catalog_rating_service/app/domain/catalog_service.py`, clase
`CatalogService`.

```python
class CatalogService:
    def __init__(self, catalog_repository: CatalogRepository | None = None):
        self.catalog_repository = catalog_repository or CatalogRepository()

    def create_content(self, data: dict, admin_user_id: str) -> dict:
        normalized = self._validate_content_payload(data)
        self._validate_admin_user(admin_user_id)
        self._ensure_slug_available(normalized["slug"])
        return self.catalog_repository.create_content(normalized, admin_user_id)
```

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

```python
class RecommendationService:
    def __init__(self, catalog_repository: CatalogRepository | None = None):
        self.catalog_repository = catalog_repository or CatalogRepository()

    def get_personalized_recommendations(self, profile_id, recent_content_ids, limit):
        recent_ids = self._validate_recent_content_ids(recent_content_ids or [])
        recent_items = self.catalog_repository.list_contents_by_ids(recent_ids)
        rated_items = self.catalog_repository.list_profile_rated_content(profile_id)
        candidates = self.catalog_repository.list_recommendation_candidates()
```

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

## Resumen

| Principio | Archivo 1 | Archivo 2 | Archivo admin | Archivo fase 3 |
|-----------|-----------|-----------|---------------|----------------|
| **SRP** | `auth_service/.../auth.service.ts` | `service_notification/.../notification.service.ts` | `frontend/src/components/AdminRoute.tsx` | `catalog_rating_service/app/domain/recommendation_service.py` |
| **OCP** | `catalog_rating_service/.../catalog_repository.py` | `auth_service/.../account.repository.ts` | `gateway/src/catalog/catalog.controller.ts` | `gateway/src/common/plan.guard.ts` |
| **LSP** | `catalog_rating_service/app/utils/errors.py` | `catalog_rating_service/app/grpc_server.py` | `gateway/src/common/auth.guard.ts` | `playback_notification_service/.../grpc-business-rules.interceptor.ts` |
| **ISP** | `auth_service/.../auth-grpc.interface.ts` | `auth_service/.../auth-response.interface.ts` | `frontend/src/api/adminCatalog.ts` | `catalog_rating_service/proto/catalog_rating.proto` |
| **DIP** | `subscription-fx-service/.../subscription_service.go` | `service_notification/.../event-processor.service.ts` | `catalog_rating_service/app/domain/catalog_service.py` | `catalog_rating_service/app/domain/recommendation_service.py` |
