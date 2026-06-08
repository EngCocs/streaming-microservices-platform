# Auth Service

Microservicio gRPC de autenticacion, sesiones y perfiles de Quetzal TV.

## CDU de alto nivel - Primera descomposición

![primera descomposicion](./docs/img/primera_descomposicion.png)

## CDU Expandidos

### CDU Autenticación y sesiones

![autenticacion y sesiones](./docs/img/autenticacion_sesiones_cdu.png)

| Atributo | Descripción |
|---|---|
| Nombre | Autenticación y sesiones |
| Actor Principal | Usuario |
| Actor Secundario | Proveedor OAuth |
| Precondiciones | El usuario tiene acceso a internet y un dispositivo con navegador. |
| Flujo Principal | 1. El usuario accede a la plataforma y selecciona registrarse o iniciar sesión.<br>2. Si es nuevo, ingresa nombre, correo y contraseña. El sistema crea la cuenta con un perfil por defecto.<br>3. Si ya tiene cuenta, ingresa sus credenciales. El sistema las valida e inicia la sesión.<br>4. El sistema mantiene la sesión activa y la renueva automáticamente cuando está próxima a expirar.<br>5. El usuario puede cerrar sesión en cualquier momento. El sistema invalida la sesión y redirige al inicio. |
| Flujos Alternativos | 1a. OAuth: El usuario selecciona continuar con Google o GitHub en cualquiera de los pasos de registro o inicio de sesión.<br>El proveedor confirma la identidad y el sistema crea o recupera la cuenta automáticamente. |
| Flujos de Excepción | 2a. Correo ya registrado: el sistema notifica el error y termina el flujo.<br>2b. Contraseña inválida: el sistema solicita corregirla.<br>3a. Credenciales incorrectas: el sistema muestra mensaje genérico de error.<br>4a. Token expirado: el sistema cierra la sesión y redirige al inicio. |
| Postcondiciones | El usuario queda autenticado con acceso a la plataforma, o su sesión queda invalidada según la acción realizada. |

### CDU Gestión de perfiles

![gestion perfiles](./docs/img/perfiles_cdu.png)

| Atributo | Descripción |
|---|---|
| Nombre | Gestión de perfiles |
| Actor Principal | Usuario |
| Precondiciones | El usuario tiene una sesión activa en la plataforma. |
| Flujo Principal | 1. El usuario accede a la sección de perfiles de su cuenta.<br>2. El sistema muestra la lista de perfiles existentes.<br>3. El usuario puede crear un nuevo perfil ingresando un nombre. El sistema verifica que no se supere el límite de 5 perfiles y que el nombre no esté repetido.<br>4. El usuario puede seleccionar un perfil existente y editarle el nombre. El sistema verifica que el nuevo nombre no esté en uso.<br>5. El usuario puede eliminar un perfil existente. El sistema solicita confirmación antes de proceder. |
| Flujos Alternativos | No aplica. |
| Flujos de Excepción | 3a. Límite de perfiles alcanzado: el sistema muestra un mensaje indicando que ya se tienen 5 perfiles y no permite crear uno nuevo.<br>3b. Nombre duplicado al crear: el sistema solicita ingresar un nombre diferente.<br>4a. Nombre duplicado al editar: el sistema solicita ingresar un nombre diferente.<br>5a. Intento de eliminar el único perfil: el sistema no permite la acción e informa que debe existir al menos un perfil. |
| Postcondiciones | Los perfiles de la cuenta quedan actualizados según la acción realizada por el usuario. |

## Requerimientos funcionales (RF)

| ID | Descripción | Prioridad |
|---|---|---|
| RF-01 | El sistema permite registrar una cuenta ingresando nombre, correo electrónico y contraseña. | Alta |
| RF-02 | El sistema verifica que el correo no esté registrado previamente antes de crear la cuenta. | Alta |
| RF-03 | El sistema crea un perfil por defecto automáticamente al registrar una cuenta nueva. | Alta |
| RF-04 | El sistema permite iniciar sesión con correo electrónico y contraseña. | Alta |
| RF-05 | El sistema permite iniciar sesión o registrarse mediante OAuth con Google o GitHub. | Alta |
| RF-06 | El sistema permite cerrar sesión invalidando la sesión activa del usuario. | Alta |
| RF-07 | El sistema renueva el token de sesión automáticamente cuando está próximo a expirar. | Alta |
| RF-08 | El sistema permite crear perfiles adicionales dentro de una cuenta con un máximo de 5. | Alta |
| RF-09 | El sistema verifica que el nombre de cada perfil sea único dentro de la misma cuenta. | Media |
| RF-10 | El sistema permite listar todos los perfiles asociados a una cuenta. | Alta |
| RF-11 | El sistema permite editar el nombre de un perfil existente. | Media |
| RF-12 | El sistema permite eliminar un perfil, siempre que la cuenta tenga al menos uno activo. | Media |

## Requisitos no funcionales (RNF)

| ID | Descripción |
|---|---|
| RNF-01 | El servicio de autenticación debe responder en menos de 500ms el 95% de las peticiones bajo carga normal. |
| RNF-02 | El token JWT debe tener una expiración máxima de 15 minutos. El refresh token debe expirar en 7 días. |
| RNF-03 | El servicio debe estar disponible el 99.9% del tiempo, equivalente a menos de 9 horas de inactividad al año. |
| RNF-04 | El sistema debe soportar mínimo 80 solicitudes de autenticación concurrentes sin superar 800ms de tiempo de respuesta. |
| RNF-05 | El historial de auditoría de credenciales debe registrar el 100% de los cambios de correo o contraseña sin excepción. |
| RNF-06 | Cada cuenta puede tener un máximo de 5 perfiles activos simultáneamente. |
| RNF-07 | El código del servicio debe mantener una cobertura mínima de pruebas unitarias del 80%. |

## Diagrama de componentes
![diagrama componentes](./docs/img/Diagrama_de_componentes.vpd.png)

## Diagrama ER

![Diagrama ER](./docs/img/diagrama_er.png)

## Diagramas de secuencia

### Login

![secuencia login](./docs/img/secuencia_login.png)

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
.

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
