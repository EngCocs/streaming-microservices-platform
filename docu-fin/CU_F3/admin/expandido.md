# Casos de Uso - Módulo de Administración (Quetxal TV)

## Índice
1. [[UC-ADM-01] Iniciar Sesión](#uc-adm-01-iniciar-sesion)
2. [[UC-ADM-02] Actualizar Datos de Perfil](#uc-adm-02-actualizar-datos-de-perfil)
3. [[UC-ADM-03] Gestionar Títulos](#uc-adm-03-gestionar-titulos)
4. [[UC-ADM-04] Programar y Calendarizar Estrenos](#uc-adm-04-programar-y-calendarizar-estrenos)
5. [[UC-ADM-05] Generar Reportes](#uc-adm-05-generar-reportes)
---

### [UC-ADM-01] Iniciar Sesión

| Atributo | Descripción |
| --- | --- |
| **Nombre** | Iniciar Sesión |
| **Actor Principal** | Administrador |
| **Precondiciones** | El Administrador debe estar registrado previamente en la base de datos del servicio de autenticación con las credenciales y roles correspondientes. |
| **Flujo Principal** | 1. El Administrador accede a la interfaz de inicio de sesión del panel de control de Quetxal TV.<br>2. El Administrador ingresa su correo electrónico y su contraseña en los campos correspondientes.<br>3. El sistema envía las credenciales de forma segura hacia el servicio de autenticación (Auth Service).<br>4. El sistema valida la existencia del usuario y la correspondencia de la contraseña en la base de datos.<br>5. El sistema genera un token de sesión seguro (JWT) que codifica la identidad y el rol de Administrador.<br>6. El sistema otorga el acceso al panel y redirige al Administrador hacia el dashboard principal. |
| **Flujos Alternativos** | No aplica. |
| **Flujos de Excepción** | **4a. Credenciales incorrectas:** El correo o la contraseña no coinciden con los registros del sistema. El servicio deniega el acceso emitiendo un error de autenticación (gRPC UNAUTHENTICATED), muestra un mensaje de advertencia en la interfaz y mantiene la pantalla de ingreso sin generar ningún token de sesión.<br><br>|
| **Postcondiciones** | Se establece una sesión segura en la aplicación cliente mediante el almacenamiento local del token JWT. El Administrador queda plenamente facultado y autorizado en el backend para realizar las llamadas a los métodos restringidos del panel de control. |

---

### [UC-ADM-02] Actualizar Datos de Perfil

| Atributo | Descripción |
| --- | --- |
| **Nombre** | Actualizar Datos de Perfil |
| **Actor Principal** | Administrador |
| **Precondiciones** | El usuario debe estar autenticado mediante un token JWT válido y poseer el rol de Administrador. |
| **Flujo Principal** | 1. El Administrador accede al panel de control y selecciona el módulo de configuración de su cuenta de usuario.<br>2. El sistema verifica la validez del token, comprueba los permisos asociados y despliega un formulario con la información básica actual del perfil.<br>3. El Administrador modifica los datos generales habilitados en los campos de edición.<br>4. El Administrador confirma los cambios introducidos y envía el formulario.<br>5. El sistema procesa la información, actualiza el registro correspondiente en la base de datos de autenticación y confirma la operación desplegando un mensaje de éxito. |
| **Flujos Alternativos** | **3a. Cambiar contraseña:** El Administrador opta por actualizar su clave de acceso confidencial. El sistema despliega un sub-formulario que solicita de forma obligatoria la contraseña actual, la nueva contraseña y la confirmación de la misma. El sistema verifica las políticas de complejidad requeridas antes de actualizar el hash de seguridad en la base de datos.<br><br>**3b. Cambiar correo:** El Administrador decide modificar su dirección de correo electrónico principal. El sistema solicita el nuevo correo, valida que no esté duplicado en la plataforma y procede a la actualización de la identidad del usuario en el servicio. |
| **Flujos de Excepción** | **2a. Permisos insuficientes:** El token de sesión proporcionado es inválido, está corrupto o expiró. El sistema deniega inmediatamente el acceso al módulo de configuración (HTTP 401/403) y redirige al usuario a la pantalla de login.<br><br>**3a.1. Contraseña actual incorrecta:** La clave de verificación ingresada en el flujo extendido no coincide con el registro vigente. El sistema bloquea la actualización, emite un mensaje de error explícito y no modifica los datos.<br><br>**3b.1. Correo electrónico duplicado:** La nueva dirección de correo ingresada ya se encuentra registrada por otra cuenta en el sistema. El servicio cancela la operación y solicita ingresar una dirección diferente. |
| **Postcondiciones** | Los datos del perfil del Administrador quedan consolidados y actualizados de manera permanente en el almacenamiento del Auth Service. Cualquier intento de inicio de sesión posterior al flujo de extensión requerirá el uso de las nuevas credenciales de acceso establecidas. |

---

### [UC-ADM-03] Gestionar Títulos

| Atributo | Descripción |
| --- | --- |
| **Nombre** | Gestionar Títulos |
| **Actor Principal** | Administrador |
| **Precondiciones** | El usuario debe estar autenticado mediante un token JWT válido y poseer el rol de Administrador. |
| **Flujo Principal** | 1. El Administrador ingresa al panel administrativo de Quetxal TV y selecciona el módulo de gestión de títulos.<br>2. El sistema valida la sesión, comprueba los privilegios del rol y recupera el listado completo de series y películas registradas en el catálogo.<br>3. El sistema despliega los títulos en una interfaz de administración ordenada.<br>4. El Administrador interactúa con las herramientas de catálogo para modificar la información del inventario multimedia.<br>5. El sistema procesa las solicitudes correspondientes y realiza la persistencia de datos en la base de datos central.<br>6. El sistema confirma la correcta ejecución de los cambios mediante un mensaje informativo. |
| **Flujos Alternativos** | **4a. CRUD en series y películas:** El Administrador ejecuta operaciones atómicas directas sobre el catálogo multimedia, pudiendo elegir entre tres acciones: 1) Crear un nuevo título registrando todos los metadatos obligatorios (título original, sinopsis, duración, clasificación por edad, categorías, reparto y géneros), 2) Modificar la ficha técnica de un contenido existente seleccionando el registro, o 3) Eliminar(Archivar | No disponible) un título obsoleto del sistema de almacenamiento. |
| **Flujos de Excepción** | **2a. Permisos insuficientes:** El token es inválido o no cuenta con los permisos necesarios del rol Admin. El sistema restringe el acceso al catálogo y redirige a la pantalla de autenticación.<br><br>**4a.1. Formulario técnico incompleto:** Al crear o editar un registro manual, se omiten campos obligatorios o la duración se define con valores negativos. El sistema detiene la persistencia, marca los campos inválidos en la interfaz y solicita su corrección.<br><br>**5a. Fallo en la subida a Google Cloud Storage (GCS) (Excepción Técnica):** Si durante la subida del póster o el video al bucket de GCS los servidores de almacenamiento no responden o las credenciales expiran, el API Gateway intercepta la excepción, cancela el registro en la base de datos (rollback) y devuelve al administrador un código HTTP 502 (Bad Gateway).<br><br>**5b. Error de conexión con PostgreSQL (Excepción Técnica):** Si la base de datos PostgreSQL está caída o pierde conexión durante la transacción gRPC, el microservicio de catálogo aborta la operación y devuelve un código de estado gRPC `UNAVAILABLE`. |
| **Postcondiciones** | La base de datos central de contenido se actualiza reflejando inmediatamente las altas, bajas y modificaciones. Los cambios quedan totalmente visibles y disponibles para ser consultados por otros componentes del ecosistema como el microservicio de Catalog Rating Service. |

---

### [UC-ADM-04] Programar y Calendarizar Estrenos

| Atributo | Descripción |
| --- | --- |
| **Nombre** | Programar y Calendarizar Estrenos |
| **Actor Principal** | Administrador |
| **Precondiciones** | El usuario debe estar autenticado mediante un token JWT válido y poseer el rol de Administrador. El contenido multimedia seleccionado debe existir previamente en el catálogo en un estado pendiente o no publicado. |
| **Flujo Principal** | 1. El Administrador accede al panel de control y abre el submódulo de calendarización de estrenos.<br>2. El sistema valida las credenciales y despliega la lista de películas y series pendientes de lanzamiento público.<br>3. El Administrador selecciona el título que desea calendarizar.<br>4. El Administrador abre el selector temporal e introduce la fecha y hora exacta planificada para la liberación automática del contenido.<br>5. El Administrador confirma los datos de la agenda de publicación.<br>6. El sistema registra la marca de tiempo de lanzamiento y actualiza el estado del título a "Programado" en la base de datos.<br>7. El sistema confirma la correcta calendarización del estreno con un mensaje en pantalla. |
| **Flujos Alternativos** | No aplica. |
| **Flujos de Excepción** | **2a. Permisos insuficientes:** El token de sesión no es válido. El sistema bloquea el módulo de programación y fuerza la redirección al login.<br><br>**4a. Configuración cronológica inválida:** El Administrador intenta programar un estreno seleccionando una fecha u hora correspondiente al pasado. El sistema rechaza la solicitud, muestra una alerta indicando la incongruencia temporal y mantiene los datos abiertos para su corrección obligatoria.<br><br>**6a. Fallo en la persistencia del programador cron (Excepción Técnica):** Si la fecha y hora seleccionadas no pueden almacenarse en el planificador debido a fallos del motor o bloqueo de tablas en la base de datos de catálogo, el sistema revierte el estado del contenido de "Programado" a "Borrador" para evitar publicaciones inconsistentes y emite un código gRPC `INTERNAL`. |
| **Postcondiciones** | El título multimedia queda asociado de manera estricta a un evento cronológico en el backend. Al alcanzarse la fecha y hora especificadas, el sistema modificará de forma automatizada el estado del contenido a visible, permitiendo que la cartelera pública lo exponga a los suscriptores sin requerir intervención manual adicional. |

---

### [UC-ADM-05] Generar Reportes

| Atributo | Descripción |
| --- | --- |
| **Nombre** | Generar Reportes |
| **Actor Principal** | Administrador |
| **Precondiciones** | El usuario debe estar autenticado mediante un token JWT válido y poseer el rol de Administrador. |
| **Flujo Principal** | 1. El Administrador ingresa a la sección de reportes y auditoría del panel administrativo.<br>2. El sistema verifica el token y despliega la consola con los filtros de consolidación (rango de fechas, módulo del sistema y métricas requeridas).<br>3. El Administrador establece los parámetros de filtrado según sus necesidades de visualización.<br>4. El Administrador selecciona la modalidad de exportación de datos deseada.<br>5. El sistema procesa los filtros de forma interna y recopila los registros históricos desde los módulos de almacenamiento correspondientes.<br>6. El sistema genera el archivo estructurado y procesa la descarga directa del documento en el dispositivo del Administrador. |
| **Flujos Alternativos** | **4a. Generar reporte en CSV:** El Administrador selecciona la exportación de datos planos. El sistema organiza la información en formato de valores separados por comas (`.csv`), optimizando la estructura para su posterior procesamiento o importación en herramientas analíticas externas.<br><br>**4b. Generar reporte en PDF:** El Administrador selecciona la exportación de documentos formales. El sistema compila la información y aplica una hoja de estilo corporativa fija para generar un archivo comprimido de documento portátil (`.pdf`), estructurado con encabezados institucionales y tablas fijas listas para impresión. |
| **Flujos de Excepción** | **2a. Permisos insuficientes:** El token de acceso es inválido o expiró. El sistema interrumpe la consulta de datos y redirige al login.<br><br>**5a. Ausencia de datos en el rango seleccionado:** Los criterios y filtros ingresados por el Administrador no arrojan ninguna coincidencia en la base de datos. El sistema detiene la compilación del archivo, muestra un aviso advirtiendo que no existen registros disponibles para los parámetros dados y cancela el proceso de descarga del documento.<br><br>**6a. Fallo en la compilación del reporte (Excepción Técnica):** Si hay un error de memoria del servidor NestJS o de la biblioteca de generación de PDFs (`pdfkit` / `jspdf`) al estructurar los datos históricos, el sistema interrumpe la compilación y devuelve un error HTTP 500. |
| **Postcondiciones** | El sistema genera con éxito una copia estática de los datos administrativos solicitados en el formato seleccionado. Esta operación se ejecuta estrictamente como una acción de solo lectura, por lo que el estado operacional de las bases de datos transaccionales se mantiene inalterado. |

---

### [UC-SYS-01] Purgar Cuentas Inactivas (Mantenimiento Automático)

| Atributo | Descripción |
| --- | --- |
| **Nombre** | Purgar Cuentas Inactivas (Mantenimiento Automático) |
| **Actor Principal** | Temporizador / Cron (Sistema) |
| **Precondiciones** | El Cronjob debe estar desplegado y programado en el servidor/clúster de Kubernetes, con acceso de lectura y escritura a las bases de datos de Auth. |
| **Flujo Principal** | 1. El Temporizador detona el Cronjob en la hora prefijada (ej. cada medianoche).<br>2. El sistema realiza una consulta en `db_auth` identificando las cuentas cuyo último inicio de sesión o fecha de actividad sea superior al período prefijado de X tiempo (ej. 30 días).<br>3. El sistema realiza la eliminación lógica (borrado lógico / archivado) de las cuentas inactivas identificadas y sus perfiles asociados.<br>4. El sistema escribe un log detallado de la purga en la tabla de auditoría para su posterior inspección por el Administrador. |
| **Flujos Alternativos** | No aplica. |
| **Flujos de Excepción** | **2a. Pérdida de conexión con PostgreSQL (Excepción Técnica):** Si la base de datos no está disponible al ejecutarse el Cronjob, este reporta un error crítico en la consola de orquestación, aborta la transacción y suspende la purga hasta la próxima ejecución.<br><br>**3a. Fallo de integridad referencial o escritura (Excepción Técnica):** Si ocurre un error de integridad referencial al intentar desactivar perfiles asociados a una cuenta, el sistema realiza un rollback transaccional total y guarda la alerta técnica del error en los logs del clúster. |
| **Postcondiciones** | Se depuran las cuentas inactivas del sistema liberando recursos en el almacenamiento, y se registran los eventos en la tabla de auditoría para fines de reporte. |

---

## Diagramas de Casos de Uso del Administrador y Sistema

### Diagrama General del Administrador de la Plataforma
![Diagrama de Casos de Uso del Administrador](nuevo_admin.svg)

### Diagrama del Cronjob de Mantenimiento Automático (Sistema)
![Diagrama de Casos de Uso del Cronjob](nuevo_cronjob.svg)