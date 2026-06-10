### 1. Gestionar Cuenta y Perfiles

| Atributo | Descripción |
| --- | --- |
| **Caso de Uso** | Gestionar Cuenta y Perfiles |
| **Actor Principal** | Usuario |
| **Precondiciones** | El usuario debe haber iniciado sesión correctamente en el sistema. |
| **Flujo Principal** | 1. El usuario accede a la sección de configuración de su cuenta o perfiles.<br>2. El sistema muestra la información actual (datos de la cuenta y perfiles existentes).<br>3. El usuario selecciona la opción a modificar (editar datos generales, crear, editar o eliminar un perfil).<br>4. El usuario guarda los cambios y el sistema actualiza la base de datos. |
| **Flujos Alternativos** | - **Cambiar Credenciales:** El usuario solicita actualizar su contraseña o correo, requiriendo verificación adicional (ej. código al correo).<br>- **Gestionar Perfiles:** El usuario navega a la sección de perfiles específicos para personalizar preferencias individuales. |
| **Flujos de Excepción** | - La sesión del usuario ha expirado. El sistema redirige al inicio de sesión.<br>- La base de datos de perfiles (`auth_service`) no responde. El sistema muestra un mensaje de error y no guarda los cambios. |
| **Postcondiciones** | La información de la cuenta o del perfil queda actualizada exitosamente en el sistema. |

---

### 2. Gestionar Suscripción

| Atributo | Descripción |
| --- | --- |
| **Caso de Uso** | Gestionar Suscripción |
| **Actor Principal** | Usuario |
| **Actores Secundarios** | API FX/Pagos |
| **Precondiciones** | El usuario debe estar autenticado en el sistema. |
| **Flujo Principal** | 1. El usuario ingresa a la sección de facturación.<br>2. El sistema muestra el estado actual de la suscripción y los planes disponibles.<br>3. El usuario selecciona un método de pago y confirma la transacción.<br>4. El sistema invoca a la API FX/Pagos para procesar el cobro y autorizar la transacción (Include: Procesar Pago).<br>5. La suscripción se activa o renueva. |
| **Flujos Alternativos** | - **Cambiar Plan:** El usuario decide hacer un *upgrade* o *downgrade* de su suscripción antes de procesar el pago.<br>- **Cancelar Plan:** El usuario solicita dar de baja la renovación automática. |
| **Flujos de Excepción** | - La API de pagos rechaza la tarjeta por fondos insuficientes o datos inválidos.<br>- Falla la conversión de divisas en el servicio FX (si aplica). |
| **Postcondiciones** | El estado de la suscripción del usuario cambia a "Activa", "Cancelada" o "Actualizada". |

---

### 3. Consultar Catálogo

| Atributo | Descripción |
| --- | --- |
| **Caso de Uso** | Consultar Catálogo |
| **Actor Principal** | Usuario |
| **Precondiciones** | El usuario debe tener un perfil activo y haber iniciado sesión. |
| **Flujo Principal** | 1. El usuario ingresa a la pantalla principal.<br>2. El sistema carga las categorías y miniaturas desde el `catalog_service`.<br>3. El usuario selecciona un título.<br>4. El sistema muestra la sinopsis, elenco y duración (Include: Ver Detalles). |
| **Flujos Alternativos** | - **Filtrar Búsqueda:** El usuario utiliza la barra de búsqueda para encontrar contenido por género, actor o título específico. |
| **Flujos de Excepción** | - Timeout en la respuesta del servicio de catálogo o error de conexión. El sistema muestra un mensaje de error amigable.<br>- La búsqueda no arroja ningún resultado. El sistema muestra un mensaje de "Sin resultados". |
| **Postcondiciones** | El usuario tiene en pantalla la información necesaria para decidir si reproduce el contenido. |

---

### 4. Reproducir Contenido

| Atributo | Descripción |
| --- | --- |
| **Caso de Uso** | Reproducir Contenido |
| **Actor Principal** | Usuario |
| **Precondiciones** | El usuario debe tener una suscripción activa y haber seleccionado un título. |
| **Flujo Principal** | 1. El usuario presiona el botón de "Reproducir".<br>2. El sistema conecta con el servicio de *streaming* y valida los derechos de reproducción (DRM).<br>3. El contenido comienza a reproducirse.<br>4. El sistema guarda la marca de tiempo actual del usuario (Include: Registrar Historial). |
| **Flujos Alternativos** | - **Reanudar Contenido:** El usuario selecciona un título previamente empezado. El sistema lee el historial y reanuda desde el minuto exacto.<br>- **Ajustar Calidad:** El usuario modifica manualmente la resolución del video o cambia el idioma/subtítulos durante la reproducción. |
| **Flujos de Excepción** | - El ancho de banda del usuario cae. El sistema detecta la baja velocidad y reduce automáticamente la calidad del video (Adaptive Bitrate) o pausa para cargar el búfer.<br>- Error de DRM o archivo de video corrupto. El sistema detiene la reproducción y muestra un mensaje de error. |
| **Postcondiciones** | El progreso de visualización queda guardado en la base de datos de historial. |

---

### 5. Calificar y Reseñar

| Atributo | Descripción |
| --- | --- |
| **Caso de Uso** | Calificar y Reseñar |
| **Actor Principal** | Usuario |
| **Precondiciones** | El usuario debe haber interactuado con el título (haberlo visto total o parcialmente). |
| **Flujo Principal** | 1. El usuario selecciona la opción de calificar un título.<br>2. El sistema verifica que la sesión sea válida (Include: Validar Autenticación).<br>3. El usuario asigna una puntuación de 1 a 5 estrellas.<br>4. El sistema confirma que la calificación ha sido guardada exitosamente. |
| **Flujos Alternativos** | - **Escribir Reseña:** El usuario decide redactar un comentario de texto explicando su calificación.<br>- **Editar Reseña:** El usuario modifica una reseña o calificación otorgada previamente. |
| **Flujos de Excepción** | - El sistema detecta palabras inapropiadas en la reseña escrita y bloquea la publicación, mostrando una alerta.<br>- Falla la conexión con la base de datos al intentar guardar. El sistema notifica al usuario que reintente más tarde. |
| **Postcondiciones** | La calificación del usuario es visible públicamente y el sistema actualiza en segundo plano el promedio global del título. |

---

### 6. Sistema de Notificaciones

| Atributo | Descripción |
| --- | --- |
| **Caso de Uso** | Generar Alertas y Notificaciones |
| **Actor Principal** | Sistema Interno |
| **Actores Secundarios** | Servicio de Correo |
| **Precondiciones** | Debe ocurrir un evento disparador (ej. pago exitoso, nuevo inicio de sesión, estreno de serie). |
| **Flujo Principal** | 1. El Sistema Interno detecta un evento relevante.<br>2. Se estructura el mensaje de la alerta con los datos correspondientes.<br>3. El sistema invoca el protocolo de envío (Include: Enviar Correo).<br>4. El Servicio de Correo despacha el mensaje a la bandeja del usuario. |
| **Flujos Alternativos** | No Aplica |
| **Flujos de Excepción** | - La dirección de correo electrónico del usuario ya no existe o rechaza el mensaje (rebote).<br>- El proveedor SMTP externo está caído. El sistema encola el mensaje para reintentos posteriores. |
| **Postcondiciones** | El mensaje es entregado con éxito o registrado en los *logs* de errores del servidor para su posterior análisis. |