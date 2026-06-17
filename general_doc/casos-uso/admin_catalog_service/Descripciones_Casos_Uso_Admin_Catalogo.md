# Panel de Administración y Catálogo Dinámico

## Tabla de Contenidos

- [Panel de Administración y Catálogo Dinámico](#panel-de-administración-y-catálogo-dinámico)
  - [Tabla de Contenidos](#tabla-de-contenidos)
  - [NIVEL 3 — Sub-procesos de Negocio](#nivel-3--sub-procesos-de-negocio)
  - [L3-1 — Gestionar catálogo administrativo](#l3-1--gestionar-catálogo-administrativo)
  - [NIVEL 4 — Casos de Uso del Negocio](#nivel-4--casos-de-uso-del-negocio)
  - [UC-ADM-01 — Acceder al panel administrativo](#uc-adm-01--acceder-al-panel-administrativo)
  - [UC-ADM-02 — Consultar catálogo administrativo](#uc-adm-02--consultar-catálogo-administrativo)
  - [UC-ADM-03 — Crear contenido](#uc-adm-03--crear-contenido)
  - [UC-ADM-04 — Editar contenido](#uc-adm-04--editar-contenido)
  - [UC-ADM-05 — Eliminar contenido](#uc-adm-05--eliminar-contenido)
  - [UC-ADM-06 — Programar estreno](#uc-adm-06--programar-estreno)

---

## NIVEL 3 — Sub-procesos de Negocio

---

## L3-1 — Gestionar catálogo administrativo

| Campo | Descripción |
|---|---|
| Descripción | Este subproceso permite que un administrador mantenga el catálogo de Quetxal TV sin modificar directamente la base de datos. Desde el panel se pueden crear películas o series, editar sus metadatos, archivar títulos y definir la fecha en que un estreno será visible para los usuarios. |
| Actores | Administrador, API Gateway, Auth Service, Catalog Rating Service. |
| Precondiciones | El usuario inició sesión. Su cuenta tiene rol `admin`. El gateway puede validar el JWT. El servicio de catálogo está disponible. |
| Postcondiciones | Los cambios quedan reflejados en el catálogo administrativo. El catálogo público solo muestra contenido con estado publicado y fecha de publicación vigente. |
| Secuencia normal | 1. El administrador entra al panel administrativo y el frontend valida el rol de la cuenta.<br>2. El administrador consulta el listado de títulos y el gateway valida JWT + rol `admin`.<br>3. El administrador crea o edita una película/serie; catálogo valida y guarda metadatos, categorías, géneros, reparto y temporadas/episodios si aplica.<br>4. El administrador elimina un título; el sistema lo marca como `ARCHIVED`.<br>5. El administrador programa un estreno; el sistema guarda la fecha de publicación. |
| Excepciones | E1. Si el JWT no existe, expiró o no es válido, el gateway responde `401 Unauthorized`.<br>E2. Si el usuario no tiene rol `admin`, el frontend lo redirige y el gateway responde `403 Forbidden`.<br>E3. Si catálogo no responde, el gateway devuelve error controlado y no confirma la operación. |
| Rendimiento | Las consultas deben responder en menos de 2 segundos en condiciones normales. Las escrituras no deberían superar 3 segundos. |
| Frecuencia | Media. Se usa cuando se administra o actualiza el catálogo. |
| Importancia | Crítica. Sin este módulo no se puede mantener el catálogo de forma operativa. |
| Urgencia | Alta, porque el panel administrativo es parte del alcance principal solicitado para la Fase 2. |
| Comentarios | La carga real a GCS no pertenece a este caso. El panel solo guarda `poster_url` y `video_url`. La auditoría por triggers queda a cargo del módulo de auditoría, pero este flujo envía el usuario responsable. |

---

## NIVEL 4 — Casos de Uso del Negocio

---

## UC-ADM-01 — Acceder al panel administrativo

| Campo | Descripción |
|---|---|
| Descripción | Permite que una cuenta con rol `admin` entre a la sección administrativa. La validación se hace en frontend para no mostrar vistas indebidas y en gateway para bloquear llamadas directas a endpoints admin. |
| Actores | Administrador, Usuario autenticado, API Gateway, Auth Service. |
| Precondiciones | El usuario tiene sesión iniciada y el JWT incluye el rol de la cuenta. |
| Postcondiciones | Si la cuenta es admin, el usuario entra al panel. Si no lo es, no puede cargar ni consumir funciones administrativas. |
| Secuencia normal | 1. El administrador inicia sesión.<br>2. Auth Service valida credenciales y retorna un JWT con `role = admin`.<br>3. El administrador abre `/admin` o `/admin/catalog`.<br>4. El frontend revisa el rol guardado en el contexto de autenticación.<br>5. El panel solicita datos iniciales y el gateway valida token + rol antes de consultar catálogo.<br>6. El panel muestra el listado y las opciones de crear, editar, eliminar y programar. |
| Excepciones | E1. Si el usuario no tiene sesión activa, se redirige al login.<br>E2. Si el token expiró o es inválido, el gateway responde `401 Unauthorized`.<br>E3. Si el usuario no es admin, el frontend lo redirige y el gateway responde `403 Forbidden`. |
| Rendimiento | La validación debe ser rápida porque ocurre al entrar al panel y en cada llamada protegida. |
| Frecuencia | Media. Se ejecuta cada vez que un administrador entra al panel o consume una ruta administrativa. |
| Importancia | Crítica, porque evita que usuarios normales puedan modificar el catálogo. |
| Urgencia | Alta, ya que la protección por rol es requisito directo del módulo administrativo. |
| Comentarios | La protección real está en gateway. La protección del frontend solo mejora la navegación y evita mostrar pantallas que no corresponden. |

---

## UC-ADM-02 — Consultar catálogo administrativo

| Campo | Descripción |
|---|---|
| Descripción | Permite al administrador ver el catálogo interno de películas y series. Este listado puede incluir contenido que todavía no aparece en la cartelera pública, como estrenos programados. |
| Actores | Administrador, API Gateway, Catalog Rating Service. |
| Precondiciones | El usuario tiene rol `admin` y el servicio de catálogo está disponible. |
| Postcondiciones | El administrador visualiza los títulos existentes y puede elegir una acción sobre ellos. |
| Secuencia normal | 1. El administrador abre el listado del panel.<br>2. El frontend llama `GET /admin/catalog`.<br>3. El gateway valida JWT y rol `admin`.<br>4. El gateway consulta el catálogo administrativo por gRPC.<br>5. El frontend muestra título, tipo, año, estado, fecha de publicación y acciones disponibles. |
| Excepciones | E1. Si no hay títulos o los filtros no devuelven resultados, se muestra una lista vacía sin tratarlo como error.<br>E2. Si el servicio de catálogo falla, se muestra un mensaje de error.<br>E3. Si el usuario no es admin, el gateway responde `403 Forbidden`. |
| Rendimiento | El listado debe cargar en menos de 2 segundos en condiciones normales. |
| Frecuencia | Alta durante tareas administrativas, porque es la pantalla base desde donde se eligen las acciones sobre cada título. |
| Importancia | Alta, porque permite revisar el estado real del catálogo antes de crear, editar, eliminar o programar contenido. |
| Urgencia | Alta, ya que sin este listado el administrador no tiene punto de entrada para gestionar títulos existentes. |
| Comentarios | Este listado no reemplaza el catálogo público. El catálogo público mantiene sus propios filtros de visibilidad. |

---

## UC-ADM-03 — Crear contenido

| Campo | Descripción |
|---|---|
| Descripción | Permite registrar una película o serie nueva. El formulario recibe metadatos básicos, categorías, géneros, reparto, portada, video y, si es serie, temporadas y episodios. |
| Actores | Administrador, API Gateway, Catalog Rating Service. |
| Precondiciones | El administrador está dentro del panel y conoce los datos mínimos del contenido que va a registrar. |
| Postcondiciones | El contenido queda guardado en el catálogo. Será visible al público solo si está publicado y su fecha de publicación ya aplica. |
| Secuencia normal | 1. El administrador selecciona crear contenido.<br>2. El frontend abre el formulario de creación.<br>3. El administrador ingresa título, descripción, tipo, año, URLs y demás metadatos.<br>4. El administrador guarda y el frontend llama `POST /admin/catalog`.<br>5. El gateway valida la solicitud y envía la información a catálogo junto con el usuario responsable.<br>6. El servicio crea el contenido y sus relaciones.<br>7. El panel vuelve al listado o muestra el nuevo contenido. |
| Flujo alternativo | A1. Si el contenido es película, se guardan metadatos generales y duración, sin temporadas.<br>A2. Si el contenido es serie, se guardan temporadas y episodios además de los metadatos generales. |
| Excepciones | E1. Si faltan datos obligatorios, se rechaza la creación.<br>E2. Si el slug o identificador ya existe, no se guarda para evitar duplicados.<br>E3. Si la estructura de temporadas o episodios es inválida, se rechaza el payload.<br>E4. Si la base de datos falla, la transacción se revierte. |
| Rendimiento | La creación debería completarse en menos de 3 segundos. |
| Frecuencia | Media. Se usa cuando se incorporan nuevas películas o series al catálogo. |
| Importancia | Crítica, porque permite alimentar el catálogo dinámico solicitado en la fase. |
| Urgencia | Alta, debido a que el CRUD de contenido es una funcionalidad principal del panel admin. |
| Comentarios | `poster_url` y `video_url` son campos de texto dentro de este módulo. La subida real de archivos corresponde al módulo de GCS. |

---

## UC-ADM-04 — Editar contenido

| Campo | Descripción |
|---|---|
| Descripción | Permite modificar los datos de una película o serie existente. Se pueden cambiar metadatos, estado, URLs multimedia, reparto, categorías, géneros y estructura de serie. |
| Actores | Administrador, API Gateway, Catalog Rating Service. |
| Precondiciones | El administrador tiene acceso al panel y el contenido existe. |
| Postcondiciones | El contenido queda actualizado. Si es visible públicamente, los cambios se reflejan en la cartelera o en el detalle del título. |
| Secuencia normal | 1. El administrador selecciona editar un título.<br>2. El frontend solicita `GET /admin/catalog/:contentId`.<br>3. El formulario muestra los datos editables del contenido.<br>4. El administrador modifica los campos necesarios.<br>5. El administrador guarda y el frontend llama `PATCH /admin/catalog/:contentId`.<br>6. El gateway autoriza la solicitud.<br>7. El servicio actualiza el contenido y sus relaciones dentro de una transacción. |
| Excepciones | E1. Si el contenido ya no existe, se devuelve `404 Not Found`.<br>E2. Si el payload tiene datos inválidos, se rechaza la actualización y se conserva el estado anterior.<br>E3. Si el cambio provoca duplicidad de slug, el sistema no permite guardar.<br>E4. Si falla la transacción, la actualización se revierte. |
| Rendimiento | La edición debería completarse en menos de 3 segundos. |
| Frecuencia | Media. Se usa cuando se corrigen metadatos, URLs multimedia o estructura de series ya registradas. |
| Importancia | Alta, porque mantiene actualizado el contenido que ven los usuarios finales. |
| Urgencia | Alta, ya que editar metadatos existentes forma parte del CRUD requerido. |
| Comentarios | La edición usa el mismo contrato de metadatos que la creación, pero aplicada sobre un contenido ya existente. |

---

## UC-ADM-05 — Eliminar contenido

| Campo | Descripción |
|---|---|
| Descripción | Permite retirar un título del catálogo público. La eliminación se maneja como archivado lógico para no perder historial, calificaciones o relaciones. |
| Actores | Administrador, API Gateway, Catalog Rating Service. |
| Precondiciones | El administrador tiene acceso al panel y el contenido existe. |
| Postcondiciones | El contenido queda con estado `ARCHIVED` y deja de mostrarse a usuarios normales. |
| Secuencia normal | 1. El administrador presiona eliminar en un título.<br>2. El frontend muestra una confirmación.<br>3. El administrador confirma.<br>4. El frontend llama `DELETE /admin/catalog/:contentId`.<br>5. El gateway valida la solicitud y envía la operación al servicio de catálogo.<br>6. El servicio cambia el estado del contenido a `ARCHIVED`.<br>7. El frontend actualiza el listado. |
| Excepciones | E1. Si el administrador cancela la confirmación, no se envía ninguna solicitud.<br>E2. Si el contenido no existe, se devuelve `404 Not Found` o se actualiza el listado.<br>E3. Si la base de datos falla, el contenido conserva su estado anterior. |
| Rendimiento | La operación debería completarse en menos de 2 segundos. |
| Frecuencia | Baja a media. Se ejecuta solo cuando un título debe retirarse o dejar de estar disponible. |
| Importancia | Alta, porque evita mostrar contenido que ya no debe aparecer en la cartelera pública. |
| Urgencia | Media, porque no ocurre tan seguido como crear o editar, pero debe estar disponible para control operativo. |
| Comentarios | Se usa archivado lógico porque borrar físicamente puede afectar historial, ratings y auditoría. |

---

## UC-ADM-06 — Programar estreno

| Campo | Descripción |
|---|---|
| Descripción | Permite definir la fecha exacta en que un contenido será visible para los usuarios. La fecha se guarda en `published_at`. |
| Actores | Administrador, API Gateway, Catalog Rating Service. |
| Precondiciones | El contenido existe y el administrador tiene permisos para modificarlo. |
| Postcondiciones | El contenido queda calendarizado. La cartelera pública lo mostrará únicamente si está publicado y la fecha ya fue alcanzada. |
| Secuencia normal | 1. El administrador selecciona programar estreno.<br>2. El frontend abre el formulario con la fecha actual si existe.<br>3. El administrador ingresa o modifica la fecha.<br>4. El administrador guarda y el frontend llama `PATCH /admin/catalog/:contentId/schedule`.<br>5. El gateway valida la solicitud y envía la actualización al servicio de catálogo.<br>6. El servicio actualiza `published_at`.<br>7. El contenido queda sujeto al filtro de visibilidad pública. |
| Excepciones | E1. Si la fecha tiene formato inválido, se rechaza la actualización.<br>E2. Si el contenido no existe, se devuelve `404 Not Found`.<br>E3. Si el contenido está archivado, no se muestra en el catálogo público aunque tenga fecha.<br>E4. Si falla el servicio de catálogo, se conserva la fecha anterior. |
| Rendimiento | La programación debería completarse en menos de 2 segundos. |
| Frecuencia | Media. Se usa al preparar estrenos o ajustar fechas de visibilidad del catálogo. |
| Importancia | Crítica, porque controla cuándo un título pasa a estar disponible para los usuarios. |
| Urgencia | Alta, ya que la calendarización de estrenos es un requerimiento explícito de la Fase 2. |
| Comentarios | No se necesita un job programado. La visibilidad se resuelve al consultar el catálogo público usando estado y fecha de publicación. |
