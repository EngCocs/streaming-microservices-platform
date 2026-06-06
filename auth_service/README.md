# Auth Service

Microservicio gRPC de autenticacion, sesiones y perfiles de Quetxal TV.

## Contrato gRPC

El contrato esta en `proto/auth_service.proto` y expone:

- `AuthService.Register`
- `AuthService.Login`
- `AuthService.Logout`
- `AuthService.RefreshToken`
- `AuthService.ValidateToken`
- `AuthService.OAuthLogin`
- `ProfileService.CreateProfile`
- `ProfileService.ListProfiles`
- `ProfileService.UpdateProfile`
- `ProfileService.DeleteProfile`

## Variables de entorno

Copiar `.env.example` a `.env` para desarrollo local.

Variables principales:

- `AUTH_SERVICE_PORT`: puerto gRPC, por defecto `50051`.
- `DATABASE_URL`: conexion PostgreSQL del servicio.
- `JWT_SECRET`: secreto para firmar access tokens.
- `JWT_EXPIRES_IN`: expiracion del access token, maximo recomendado `15m`.
- `REFRESH_TOKEN_EXPIRES_IN`: expiracion del refresh token, recomendado `7d`.

## Base de datos

Las migraciones SQL estan en `migrations/`:

- `001_create_auth_tables.sql`
- `002_create_auth_functions.sql`
- `003_create_auth_triggers.sql`
- `004_create_account_profile_summary.sql`

Incluyen tablas, indices, funcion de conteo de perfiles, funcion transaccional para cuenta con perfil default, triggers de auditoria y vista de resumen.

Para aplicar todos los scripts en orden contra el contenedor local `db_server`:

```bash
npm run db:apply
```

Para revisar que scripts se ejecutarian sin modificar la base de datos:

```bash
npm run db:apply:dry-run
```

Por defecto usa `DB_CONTAINER=db_server`, `DB_USER=postgres` y `DB_NAME=db_auth`. Tambien puede usar `DATABASE_URL` si tienes `psql` instalado en tu maquina.

## Funcionalidades implementadas

- Registro con password hasheado, perfil default y emision de tokens.
- Login con credenciales, sesiones persistidas y validacion de cuenta activa.
- Refresh token aleatorio almacenado como hash y rotacion de sesion.
- Logout por revocacion de sesion.
- Validacion de JWT contra firma y sesion activa.
- OAuth preparado para `google` con datos ya validados por el gateway/proveedor.
- CRUD de perfiles con maximo 5 perfiles activos por cuenta.
- Validacion de nombre unico case-insensitive por cuenta.
- Archivado/borrado logico de perfiles usando `active=false` y `deleted_at`.
- Reasignacion de perfil default si se archiva el default.

## Ejecucion

```bash
npm install
npm run start:dev
```

Con Docker Compose local desde la raiz del repositorio:

```bash
docker compose -f docker-compose.local.yml up auth_service db_server
```

## Verificacion

```bash
npm run build
npm test
```
