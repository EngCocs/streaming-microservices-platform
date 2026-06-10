# CUN-01: Auth Service & Profile Service
## Descripciones Textuales de Casos de Uso
**Módulo:** Autenticación, Sesiones y Gestión de Perfiles  
**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026

---

## Tabla de Contenidos

- [Diagramas de Casos de Uso](#diagramas-de-casos-de-uso)
- [NIVEL 3 — Sub-procesos de Negocio](#nivel-3--sub-procesos-de-negocio)
  - [L3-1 — Gestionar Autenticación y Sesiones](#l3-1--gestionar-autenticación-y-sesiones)
  - [L3-2 — Gestionar Perfiles de Cuenta](#l3-2--gestionar-perfiles-de-cuenta)
- [NIVEL 4 — Casos de Uso del Negocio](#nivel-4--casos-de-uso-del-negocio)
  - [UC-AUTH-01 — Registrar Cuenta](#uc-auth-01--registrar-cuenta)
  - [UC-AUTH-02 — Iniciar Sesión](#uc-auth-02--iniciar-sesión)
  - [UC-AUTH-03 — Cerrar Sesión](#uc-auth-03--cerrar-sesión)
  - [UC-AUTH-04 — Renovar Token](#uc-auth-04--renovar-token)
  - [UC-AUTH-05 — Iniciar Sesión con OAuth](#uc-auth-05--iniciar-sesión-con-oauth)
  - [UC-PROF-01 — Crear Perfil](#uc-prof-01--crear-perfil)
  - [UC-PROF-02 — Listar Perfiles](#uc-prof-02--listar-perfiles)
  - [UC-PROF-03 — Actualizar Perfil](#uc-prof-03--actualizar-perfil)
  - [UC-PROF-04 — Eliminar Perfil](#uc-prof-04--eliminar-perfil)

---

<style>
body { font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color: #333; line-height: 1.6; }
.caso-uso-table { width: 100%; border-collapse: separate; border-spacing: 0; margin-bottom: 40px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; border: 1px solid #e0e0e0; }
.caso-uso-table th, .caso-uso-table td { padding: 15px; border-bottom: 1px solid #e0e0e0; border-right: 1px solid #e0e0e0; text-align: left; vertical-align: top; }
.caso-uso-table tr:last-child td { border-bottom: none; }
.caso-uso-table tr td:last-child, .caso-uso-table tr th:last-child { border-right: none; }
.header-azul { background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; text-align: center; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 18px !important; }
.label-gris { background-color: #e2e8f0; font-weight: 600; width: 20%; color: #2d3748; }
.header-secuencia { background-color: #e9ecef; font-weight: 600; text-align: center; color: #495057; }
.celda-numero { text-align: center; width: 5%; font-weight: bold; color: #6c757d; }
.celda-accion { width: 37%; }
.celda-reaccion { width: 38%; }
</style>

---

## Diagramas de Casos de Uso

### Diagrama 1 — Primera Descomposición

![Primera Descomposición](primera_descomposicion.png)

---

### Diagrama 2 — Autenticación y Sesiones

![Autenticación y Sesiones](autenticacion_sesiones_cdu.png)

---

### Diagrama 3 — Gestión de Perfiles

![Gestión de Perfiles](perfiles_cdu.png)

---

### Diagrama 4 — Secuencia de Login

![Secuencia Login](secuencia_login.png)

---

### Diagrama 5 — Modelo Entidad-Relación

![Diagrama ER](diagrama_er.png)

---

## NIVEL 3 — Sub-procesos de Negocio

---

## [L3-1] Gestionar Autenticación y Sesiones

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-1</th>
    <th class="header-azul" colspan="3">Gestionar Autenticación y Sesiones</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV gestiona el ciclo completo de identidad de los usuarios: registro de cuenta, inicio de sesión con credenciales o proveedor OAuth, emisión y validación de JWT, cierre de sesión con invalidación del token y renovación mediante refresh token. El API Gateway consume el método gRPC ValidateToken en cada solicitud protegida para verificar la identidad sin acceder directamente a la base de datos de usuarios.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario no registrado (registro) · Usuario registrado (login/logout/refresh) · API Gateway (validación de token) · Proveedor OAuth externo (Google)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Auth Service está en ejecución con conexión a la base de datos. Para login se requiere cuenta registrada. Para OAuth se requiere token válido del proveedor externo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario obtiene un JWT firmado para acceder a recursos protegidos. El token invalidado (logout) es rechazado en todas las solicitudes posteriores aunque no haya vencido por tiempo.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario completa el formulario de registro con nombre, email y contraseña.</td>
    <td>La operación Register valida unicidad del email, aplica bcrypt a la contraseña, crea la cuenta con perfil principal y llama a SendRegistrationEmail en el Notification Service (fire-and-forget).</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El Usuario ingresa email y contraseña en el formulario de login.</td>
    <td>La operación Login compara el hash bcrypt, genera un JWT firmado con payload { accountId, email, jwtId, expiresAt } y lo retorna al cliente.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El API Gateway recibe una solicitud a un endpoint protegido con Bearer token.</td>
    <td>La operación ValidateToken verifica la firma del JWT, comprueba que el jwtId no esté en la blocklist y retorna el payload decodificado. El API Gateway propaga el contexto al microservicio destino.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>El Usuario selecciona cerrar sesión.</td>
    <td>La operación Logout registra el jwtId en la blocklist. Cualquier solicitud posterior con ese token recibe error 401, incluso si el tiempo de expiración no ha vencido.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El email ya está registrado al intentar crear una cuenta nueva.</td>
    <td>La operación retorna error ALREADY_EXISTS. No se crea ninguna cuenta ni se genera ningún token.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El JWT presentado está en la blocklist o tiene firma inválida.</td>
    <td>ValidateToken retorna error UNAUTHENTICATED. El API Gateway responde HTTP 401 al cliente sin propagar la solicitud al servicio destino.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">ValidateToken debe completarse en menos de 50 ms (p95) ya que se ejecuta en cada solicitud protegida del sistema. Login y Register deben completarse en menos de 500 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">ValidateToken: muy alta (cada solicitud protegida). Login: alta. Register y Logout: media.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica — Todo el sistema depende de la autenticación. Sin Auth Service operativo, ningún recurso protegido es accesible.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Se descompone en UC-AUTH-01 (Registrar), UC-AUTH-02 (Login), UC-AUTH-03 (Logout), UC-AUTH-04 (RefreshToken) y UC-AUTH-05 (OAuth Login). Las contraseñas se almacenan únicamente como hash bcrypt con factor de costo mínimo 10. Los mensajes de error ante credenciales inválidas son genéricos para evitar enumeración de usuarios.</td>
  </tr>
</table>

---

## [L3-2] Gestionar Perfiles de Cuenta

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-2</th>
    <th class="header-azul" colspan="3">Gestionar Perfiles de Cuenta</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV permite a cada cuenta de usuario mantener múltiples perfiles independientes. Al registrarse, se crea automáticamente un perfil principal (isDefault=true). El usuario puede crear perfiles adicionales hasta el límite permitido por su plan activo, actualizarlos y eliminar los secundarios. El historial de reproducción y las calificaciones quedan aisladas por perfil, garantizando experiencias independientes dentro de una misma cuenta.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa con JWT válido. El accountId es extraído del token por el API Gateway y propagado al Profile Service.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">Los perfiles quedan persistidos y vinculados a la cuenta. El perfil principal nunca puede ser eliminado. Los datos de un perfil no afectan los de otros perfiles de la misma cuenta.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario accede a la sección de perfiles y selecciona crear un nuevo perfil con nombre y avatar opcional.</td>
    <td>La operación CreateProfile verifica que la cuenta no haya excedido el límite de perfiles de su plan, crea el perfil con isDefault=false y retorna el objeto creado con su identificador.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El Usuario accede a la pantalla de selección de perfil.</td>
    <td>La operación ListProfiles retorna todos los perfiles de la cuenta con nombre, avatar e indicador isDefault. El usuario selecciona uno para iniciar su sesión de contenido.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El Usuario edita el nombre o avatar de un perfil existente.</td>
    <td>La operación UpdateProfile valida que el profileId pertenezca a la cuenta autenticada, aplica los cambios y retorna el perfil actualizado.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>El Usuario elimina un perfil secundario de su cuenta.</td>
    <td>La operación DeleteProfile verifica que isDefault=false y que el perfil pertenece a la cuenta, elimina el registro y retorna confirmación. El perfil desaparece de la lista.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El Usuario intenta crear un perfil cuando ya alcanzó el límite de su plan.</td>
    <td>La operación retorna error RESOURCE_EXHAUSTED indicando que debe cambiar a un plan superior para crear más perfiles.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El Usuario intenta eliminar el perfil principal (isDefault=true).</td>
    <td>La operación retorna error FAILED_PRECONDITION. El perfil principal no puede ser eliminado bajo ninguna circunstancia.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">ListProfiles y CreateProfile deben retornar en menos de 300 ms (p95). UpdateProfile y DeleteProfile en menos de 200 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. ListProfiles se ejecuta en cada selección de perfil al inicio de sesión. Create/Update/Delete son acciones ocasionales del usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Habilita la experiencia multi-perfil que diferencia Quetxal TV de servicios básicos de streaming.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Se descompone en UC-PROF-01 (Crear), UC-PROF-02 (Listar), UC-PROF-03 (Actualizar) y UC-PROF-04 (Eliminar). El límite de perfiles por plan es aplicado en este servicio usando el accountId para consultar la suscripción activa. El perfil activo seleccionado por el usuario se propaga en el JWT o en el header X-Profile-Id al resto de microservicios.</td>
  </tr>
</table>

---

## NIVEL 4 — Casos de Uso del Negocio

---

## [UC-AUTH-01] Registrar Cuenta

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-AUTH-01</th>
    <th class="header-azul" colspan="3">Registrar Cuenta</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Crea una nueva cuenta de usuario en la plataforma a partir de nombre, email y contraseña. Al completarse, genera automáticamente un perfil principal asociado a la cuenta y encola un correo de bienvenida en el Notification Service de forma asíncrona (fire-and-forget). El fallo del correo no revierte el registro.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario no registrado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El email proporcionado no existe en el sistema. La contraseña cumple los requisitos mínimos de seguridad.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La cuenta queda creada y activa. El perfil principal (isDefault=true) queda vinculado. Se encola el correo de bienvenida en el Notification Service.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario completa el formulario de registro con nombre, email y contraseña.</td>
    <td>El API Gateway recibe la solicitud y llama al método gRPC Register del Auth Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio valida que el email no exista, aplica hash bcrypt a la contraseña y persiste la cuenta en la base de datos.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio crea automáticamente el perfil principal (isDefault=true) vinculado a la cuenta recién creada.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio llama a SendRegistrationEmail en el Notification Service (fire-and-forget). Retorna confirmación de registro exitoso al cliente independientemente del resultado del correo.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El email ya existe en el sistema.</td>
    <td>El servicio retorna error ALREADY_EXISTS. No se crea ninguna cuenta ni se envía correo.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>Fallo de base de datos al persistir la cuenta.</td>
    <td>La transacción se revierte completamente. El servicio retorna error INTERNAL. No quedan registros en estado inconsistente.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación completa (validación, hash bcrypt, inserción, creación de perfil) debe completarse en menos de 500 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta una vez por cada nuevo usuario que se une a la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica — Es la puerta de entrada al ecosistema de Quetxal TV.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-AUTH-01. La creación del perfil principal es parte de la misma transacción que la cuenta; si falla el perfil, falla todo. La notificación al Notification Service (RF-NT-01) es asíncrona y no bloquea la respuesta.</td>
  </tr>
</table>

---

## [UC-AUTH-02] Iniciar Sesión

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-AUTH-02</th>
    <th class="header-azul" colspan="3">Iniciar Sesión</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Autentica a un usuario registrado verificando sus credenciales (email y contraseña) y emite un JWT firmado con payload { accountId, email, jwtId, expiresAt } que el cliente utiliza para acceder a los recursos protegidos de la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario registrado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene una cuenta activa. El Auth Service está en ejecución con acceso a la base de datos.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">Se emite un JWT válido con tiempo de expiración configurado. El cliente lo almacena para incluirlo como Bearer token en solicitudes subsiguientes.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario ingresa su email y contraseña en el formulario de login.</td>
    <td>El API Gateway llama al método gRPC Login del Auth Service con las credenciales.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio busca la cuenta por email y compara la contraseña ingresada contra el hash bcrypt almacenado.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio genera un JWT firmado con la clave secreta del entorno, un jwtId único y el tiempo de expiración configurado (JWT_EXPIRES_IN).</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio retorna el JWT al API Gateway, que lo envía al cliente. El usuario queda autenticado y puede acceder a recursos protegidos.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El email no existe o la contraseña es incorrecta.</td>
    <td>El servicio retorna un error genérico de credenciales inválidas sin indicar cuál campo es incorrecto (para evitar enumeración de usuarios). El intento queda registrado en el log.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación (incluyendo comparación bcrypt) debe completarse en menos de 500 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se ejecuta cada vez que un usuario inicia sesión en la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-AUTH-02. El JWT generado incluye un jwtId único que permite invalidación selectiva en el logout sin necesidad de revocar todos los tokens del usuario.</td>
  </tr>
</table>

---

## [UC-AUTH-03] Cerrar Sesión

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-AUTH-03</th>
    <th class="header-azul" colspan="3">Cerrar Sesión</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Invalida el JWT activo del usuario registrando su jwtId en una blocklist, de forma que cualquier solicitud posterior con ese token sea rechazada por el API Gateway aunque el tiempo de expiración aún no haya vencido.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene una sesión activa con un JWT válido y no expirado.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El jwtId queda registrado en la blocklist. Todas las solicitudes futuras con ese token reciben HTTP 401.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario selecciona cerrar sesión en la plataforma.</td>
    <td>El cliente envía el jwtId del token activo al API Gateway, que llama al método gRPC Logout.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio registra el jwtId en la blocklist con TTL igual al tiempo restante de expiración del token.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio retorna confirmación. El cliente elimina el token almacenado localmente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El jwtId ya estaba en la blocklist (doble logout).</td>
    <td>El servicio retorna éxito igualmente (operación idempotente). No se genera error al usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación debe completarse en menos de 200 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta cuando el usuario cierra sesión explícitamente.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Garantiza que sesiones robadas o tokens comprometidos puedan invalidarse de forma inmediata.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-AUTH-03. La invalidación es selectiva por jwtId, por lo que el cierre de sesión en un dispositivo no afecta sesiones activas en otros dispositivos del mismo usuario.</td>
  </tr>
</table>

---

## [UC-AUTH-04] Renovar Token

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-AUTH-04</th>
    <th class="header-azul" colspan="3">Renovar Token (RefreshToken)</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Emite un nuevo JWT de acceso usando un refresh token válido, sin requerir que el usuario ingrese sus credenciales nuevamente. Permite mantener la sesión activa de forma transparente cuando el token de acceso está por vencer.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado (sesión próxima a vencer)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario posee un refresh token válido y vigente emitido durante el último inicio de sesión.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">Se emite un nuevo JWT de acceso con un nuevo jwtId y tiempo de expiración renovado. La sesión continúa sin interrupciones.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El cliente detecta que el token de acceso está próximo a vencer o ya venció.</td>
    <td>El cliente envía el refresh token al endpoint de renovación del API Gateway.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC RefreshToken del Auth Service con el token de refresco.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio valida que el refresh token sea vigente y no haya sido revocado. Emite un nuevo JWT de acceso con nuevo jwtId y retorna el nuevo token al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El refresh token ha expirado o fue revocado.</td>
    <td>El servicio retorna error UNAUTHENTICATED. El cliente debe redirigir al usuario al formulario de login para iniciar sesión nuevamente.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación debe completarse en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media-Alta. Se ejecuta automáticamente cada vez que el token de acceso vence durante una sesión activa.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Mantiene la experiencia del usuario fluida sin interrupciones por vencimiento de token.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-AUTH-04. El refresh token tiene una vida útil configurada por REFRESH_TOKEN_EXPIRES_IN (ej. 2 días). El token de acceso tiene vida corta (JWT_EXPIRES_IN = 15m) para reducir la ventana de exposición ante compromiso.</td>
  </tr>
</table>

---

## [UC-AUTH-05] Iniciar Sesión con OAuth

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-AUTH-05</th>
    <th class="header-azul" colspan="3">Iniciar Sesión con OAuth</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario autenticarse en Quetxal TV usando una cuenta de proveedor externo (ej. Google). Si el email del proveedor ya existe en el sistema, vincula la cuenta OAuth sin crear duplicados. Si no existe, crea una cuenta nueva automáticamente y emite el JWT de la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario con cuenta en proveedor OAuth externo · Proveedor OAuth (Google)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El proveedor OAuth está configurado (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET). El token OAuth recibido del proveedor es válido.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario queda autenticado en Quetxal TV con un JWT válido. La cuenta queda vinculada al proveedor OAuth para inicios de sesión futuros.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario selecciona "Continuar con Google" en la plataforma.</td>
    <td>El cliente redirige al usuario al proveedor OAuth para autenticación.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El Usuario se autentica en el proveedor y autoriza el acceso.</td>
    <td>El proveedor retorna un token OAuth al cliente.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El cliente envía el token OAuth y el nombre del proveedor al API Gateway.</td>
    <td>El API Gateway llama al método gRPC OAuthLogin del Auth Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio valida el token con el proveedor, extrae el email y nombre. Si el email existe, vincula el proveedor. Si no existe, crea la cuenta con perfil principal. Emite JWT de Quetxal TV y lo retorna al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El token OAuth es inválido o el proveedor no responde.</td>
    <td>El servicio retorna error UNAUTHENTICATED o UNAVAILABLE según el caso. No se crea ni vincula ninguna cuenta.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación depende de la latencia del proveedor externo. La lógica interna del servicio debe completarse en menos de 300 ms adicionales al RTT del proveedor.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Usada por usuarios que prefieren no gestionar contraseñas directamente.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media — Mejora la experiencia de registro y reduce la fricción de incorporación.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-AUTH-06. Requiere GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET configurados en variables de entorno. Si el usuario creado por OAuth también quiere usar contraseña, debe establecerla desde la configuración de cuenta.</td>
  </tr>
</table>

---

## [UC-PROF-01] Crear Perfil

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-PROF-01</th>
    <th class="header-azul" colspan="3">Crear Perfil</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario autenticado crear un perfil adicional en su cuenta con nombre obligatorio y avatar opcional. El número máximo de perfiles está determinado por el plan de suscripción activo. El perfil creado es secundario (isDefault=false).</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa con JWT válido. La cuenta no ha alcanzado el límite de perfiles de su plan.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El perfil queda creado y vinculado a la cuenta con isDefault=false. Aparece en la lista de perfiles de la cuenta.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario accede a gestión de perfiles y selecciona crear nuevo perfil con nombre y avatar opcional.</td>
    <td>El API Gateway valida el JWT, extrae el accountId y llama al método gRPC CreateProfile del Profile Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio verifica que la cuenta no haya excedido el límite de perfiles según el plan activo.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio crea el perfil con isDefault=false y retorna el objeto creado con su identificador al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>La cuenta ya alcanzó el límite de perfiles del plan activo.</td>
    <td>El servicio retorna error RESOURCE_EXHAUSTED indicando que debe cambiar a un plan superior.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación debe completarse en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Acción ocasional del usuario al incorporar nuevos miembros del hogar.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-PROF-01. El límite de perfiles varía por plan: Básico=1, Estándar=2, Premium=4 (valores de referencia configurables en el Subscription Service).</td>
  </tr>
</table>

---

## [UC-PROF-02] Listar Perfiles

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-PROF-02</th>
    <th class="header-azul" colspan="3">Listar Perfiles</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Retorna la lista completa de perfiles asociados a la cuenta del usuario autenticado, incluyendo nombre, URL de avatar e indicador de perfil principal. Es el punto de entrada para la pantalla de selección de perfil al iniciar una sesión de contenido.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa con JWT válido. La cuenta tiene al menos el perfil principal creado durante el registro.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El cliente recibe la lista de perfiles. El usuario selecciona uno para iniciar su sesión de contenido. No se modifica ningún dato durante esta operación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario accede a la pantalla de selección de perfil o a la sección de gestión de perfiles.</td>
    <td>El API Gateway valida el JWT, extrae el accountId y llama al método gRPC ListProfiles.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio consulta todos los perfiles asociados al accountId en la base de datos.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio retorna la lista con id, nombre, avatarUrl e isDefault de cada perfil. El cliente renderiza la pantalla de selección.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>JWT inválido o expirado.</td>
    <td>El API Gateway rechaza la solicitud con HTTP 401. El usuario es redirigido al login.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta debe retornar en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se ejecuta en cada carga de la pantalla de selección de perfil.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-PROF-02. Operación de solo lectura. El perfil seleccionado por el usuario se propaga en el header X-Profile-Id hacia los microservicios de Playback y Catalog Rating.</td>
  </tr>
</table>

---

## [UC-PROF-03] Actualizar Perfil

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-PROF-03</th>
    <th class="header-azul" colspan="3">Actualizar Perfil</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario autenticado modificar el nombre y/o la URL de avatar de cualquier perfil de su cuenta. El servicio verifica que el perfil a actualizar pertenezca a la cuenta del solicitante antes de aplicar los cambios.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa con JWT válido. El perfil a actualizar existe y pertenece a la cuenta del usuario autenticado.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El perfil queda actualizado con los nuevos valores. Los cambios son visibles de inmediato en la interfaz.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario edita el nombre y/o avatar de un perfil y confirma los cambios.</td>
    <td>El API Gateway valida el JWT y llama al método gRPC UpdateProfile con el profileId y los nuevos valores.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio verifica que el profileId pertenezca a la cuenta autenticada (accountId del JWT).</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio aplica los cambios en la base de datos y retorna el perfil actualizado al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El profileId no pertenece a la cuenta autenticada.</td>
    <td>El servicio retorna error PERMISSION_DENIED. No se realizan cambios en la base de datos.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación debe completarse en menos de 200 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Acción ocasional del usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-PROF-03. La verificación de propiedad del perfil es crítica para evitar que un usuario modifique perfiles de otra cuenta mediante manipulación del profileId.</td>
  </tr>
</table>

---

## [UC-PROF-04] Eliminar Perfil

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-PROF-04</th>
    <th class="header-azul" colspan="3">Eliminar Perfil</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario autenticado eliminar permanentemente un perfil secundario de su cuenta. El perfil principal (isDefault=true) no puede ser eliminado bajo ninguna circunstancia. La eliminación borra el historial de reproducción y calificaciones asociados al perfil.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario autenticado</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa con JWT válido. El perfil a eliminar es secundario (isDefault=false) y pertenece a la cuenta del usuario autenticado.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El perfil queda eliminado permanentemente. El historial de reproducción y calificaciones del perfil no se conserva. Los demás perfiles de la cuenta no se ven afectados.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario selecciona eliminar un perfil secundario y confirma la acción.</td>
    <td>El API Gateway valida el JWT y llama al método gRPC DeleteProfile con el profileId.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio verifica que isDefault=false y que el profileId pertenece a la cuenta autenticada.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio elimina el perfil de la base de datos y retorna confirmación. El cliente remueve el perfil de la lista sin necesidad de recargar.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El Usuario intenta eliminar el perfil principal (isDefault=true).</td>
    <td>El servicio retorna error FAILED_PRECONDITION. El perfil principal no puede ser eliminado.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El DELETE debe completarse en menos de 300 ms (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Baja. Acción manual y ocasional del usuario.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Media.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-PROF-04. La operación es idempotente: si el perfil ya fue eliminado, el servicio retorna éxito sin error. La verificación de propiedad del perfil (profileId vs accountId del JWT) previene eliminaciones cruzadas entre cuentas.</td>
  </tr>
</table>

---

**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026
