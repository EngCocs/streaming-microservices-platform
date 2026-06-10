# Gateway

API Gateway de Quetxal TV. Expone endpoints HTTP para el cliente y se comunica con los microservicios internos por gRPC.

La documentación interactiva está disponible en:

```txt
http://localhost:3000/docs
```

## Tabla de enrutamiento

| Prefijo | Destino interno | Puerto |
| --- | --- | --- |
| `/auth/**` | `auth_service` | `50051` |
| `/profiles/**` | `auth_service` | `50051` |
| `/catalog/**` | `catalog_rating_service` | `50052` |
| `/plans` | `subscription_service` | `50053` |
| `/subscriptions/**` | `subscription_service` | `50053` |
| `/fx/**` | `subscription_service` | `50053` |
| `/playback/**` | `playback_service` | `50054` |
| `/notifications/**` | `notification_service` | `50055` |

## Rutas publicas

Estas rutas no requieren JWT. El gateway solo recibe la peticion HTTP y la reenvia al servicio correspondiente.

| Metodo | Ruta |
| --- | --- |
| `POST` | `/auth/register` |
| `POST` | `/auth/login` |
| `POST` | `/auth/oauth` |
| `POST` | `/auth/refresh` |
| `POST` | `/auth/logout` |
| `GET` | `/catalog` |
| `GET` | `/catalog/search` |
| `GET` | `/catalog/:contentId` |
| `GET` | `/catalog/:contentId/recommendation` |
| `GET` | `/plans` |
| `GET` | `/fx/rate` |
| `GET` | `/fx/convert` |

## Rutas protegidas

Estas rutas requieren el header `Authorization` con un token JWT valido.

```txt
Authorization: Bearer <access_token>
```

| Metodo | Ruta |
| --- | --- |
| `GET` | `/profiles` |
| `POST` | `/profiles` |
| `PATCH` | `/profiles/:profileId` |
| `DELETE` | `/profiles/:profileId` |
| `POST` | `/catalog/:contentId/rating` |
| `GET` | `/subscriptions/current` |
| `POST` | `/subscriptions` |
| `PATCH` | `/subscriptions/plan` |
| `DELETE` | `/subscriptions` |
| `POST` | `/fx/refresh` |
| `POST` | `/playback/progress` |
| `GET` | `/playback/resume/:contentId` |
| `GET` | `/playback/recent` |
| `DELETE` | `/playback/:contentId` |
| `POST` | `/notifications/registration` |
| `POST` | `/notifications/receipt` |
| `POST` | `/notifications/content` |
| `GET` | `/notifications/log` |

## Variables de entorno

| Variable | Descripcion | Valor local | Valor Docker |
| --- | --- | --- | --- |
| `PORT` | Puerto HTTP del gateway | `3000` | `3000` |
| `CORS_ORIGIN` | Origenes permitidos para CORS | `http://localhost:5173,http://localhost:3000` | igual |
| `AUTH_GRPC_URL` | Direccion gRPC del servicio de auth | `localhost:50051` | `auth_service:50051` |
| `CATALOG_GRPC_URL` | Direccion gRPC del catalogo | `localhost:50052` | `catalog_rating_service:50052` |
| `SUBSCRIPTION_GRPC_URL` | Direccion gRPC de suscripciones y FX | `localhost:50053` | `subscription_service:50053` |
| `PLAYBACK_GRPC_URL` | Direccion gRPC de playback | `localhost:50054` | `playback_service:50054` |
| `NOTIFICATION_GRPC_URL` | Direccion gRPC de notificaciones | `localhost:50055` | `notification_service:50055` |
| `COOKIE_NAME` | Nombre de la cookie del refresh token | `refresh_token` | `refresh_token` |
| `COOKIE_SECURE` | Marca la cookie como segura | `false` | `false` en local |
| `COOKIE_SAME_SITE` | Politica SameSite de la cookie | `lax` | `lax` |

La diferencia entre local y Docker es solo el host. En local se usa `localhost`; en Docker se usa el nombre del servicio definido en `docker-compose.local.yml`.

## Ejecutar

Desde la raiz del repositorio:

```bash
docker compose -f docker-compose.local.yml up --build -d
```

Para reconstruir solo el gateway:

```bash
docker compose -f docker-compose.local.yml up --build -d gateway
```

## Desarrollo local

Instalar dependencias:

```bash
npm install
```

Levantar en modo desarrollo:

```bash
npm run start:dev
```

Compilar:

```bash
npm run build
```

## Flujo basico de prueba

Registrar usuario:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jhon","email":"jhon@test.com","password":"password123"}'
```

Usar el `accessToken` devuelto para llamar rutas protegidas:

```bash
curl http://localhost:3000/profiles \
  -H "Authorization: Bearer <access_token>"
```

Guardar progreso de reproduccion:

```bash
curl -X POST http://localhost:3000/playback/progress \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": 1,
    "contentId": "44444444-4444-4444-4444-444444444401",
    "contentType": "movie",
    "minuteStopped": 45
  }'
```
