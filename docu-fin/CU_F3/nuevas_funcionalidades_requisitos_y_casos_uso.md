# Nuevas Funcionalidades: Requerimientos y Casos de Uso Expandidos
**Módulos:** Motor de Recomendaciones, Control Parental, Watch Party, Descargas Offline  
**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026

---

## 1. Requerimientos Funcionales (RF)

Estos son los procesos de negocio que el sistema debe hacer de manera obligatoria.

| Código | Nombre | Prioridad | Descripción | Criterio de Aceptación |
| :--- | :--- | :--- | :--- | :--- |
| **RF-NEW-01** | Visualización Dinámica de Recomendados | Alta | El sistema debe analizar el historial de reproducción de un perfil y generar dinámicamente la sección "Recomendados para ti" en la cartelera principal mediante filtrado colaborativo o basado en contenido. | Al entrar a la sección principal de un perfil, se renderiza la sección "Recomendados para ti" con títulos personalizados según reproducciones previas del perfil. |
| **RF-NEW-02** | Calificación de Contenido | Alta | El sistema debe permitir a los usuarios calificar títulos mediante estrellas o pulgares (me gusta / no me gusta) para alimentar el motor de recomendación. | La calificación se persiste por perfil y actualiza el score general del contenido de forma inmediata. |
| **RF-NEW-03** | Configuración de PIN de Control Parental | Alta | El sistema debe permitir al usuario administrador de la cuenta configurar un PIN restrictivo de 4 dígitos para perfiles secundarios específicos (perfiles infantiles). | Se almacena el PIN encriptado para el perfil seleccionado y se habilita la restricción de catálogo. |
| **RF-NEW-04** | Bloqueo de Contenido Restringido | Alta | El sistema debe impedir la reproducción de títulos con clasificaciones de edad inapropiadas (ej. PG-13, R) en perfiles infantiles a menos que se ingrese el PIN parental correcto. | Intentar reproducir un título protegido muestra un modal de validación de PIN y no carga el buffer del reproductor hasta validar el PIN de 4 dígitos. |
| **RF-NEW-05** | Creación de Salas Watch Party | Alta | El sistema debe permitir a usuarios de Plan Premium iniciar y crear salas de reproducción sincronizada en tiempo real mediante WebSockets. | Solo el rol Premium puede invocar la creación de la sala, generando un código de invitación al instante. |
| **RF-NEW-06** | Unión a Sala Watch Party | Alta | El sistema debe permitir que cualquier tipo de usuario (Básico, Estándar o Premium) se una a una sala de Watch Party activa mediante el uso de un código de acceso o enlace. | Al ingresar un código de sala válido, el usuario es agregado a la sesión y se le renderiza el reproductor sincronizado. |
| **RF-NEW-07** | Sincronización en Tiempo Real de Reproducción | Alta | El sistema debe sincronizar automáticamente eventos de reproducción (Play, Pause, Seek/Saltos de tiempo) iniciados por cualquier miembro participante o el creador en la Watch Party mediante comunicación bidireccional por WebSockets. | Si un usuario participante pausa o salta en el video, la acción se replica de manera simultánea en el reproductor de todos los demás integrantes de la sala en menos de 1 segundo. |
| **RF-NEW-08** | Descarga de Contenido Local (Simulada/Cifrada) | Alta | El sistema debe permitir la descarga y almacenamiento local cifrado de contenidos multimedia en IndexedDB utilizando Service Workers. | La descarga guarda los fragmentos del video de forma local y los deja listos para su uso sin conexión. |
| **RF-NEW-09** | Control de Plan para Descargas | Alta | El sistema debe validar que la función de descarga esté permitida únicamente para los planes autorizados (exclusivo para Plan Premium, bloqueado para Plan Básico y Estándar). | Intentar descargar con un plan no permitido (Básico o Estándar) bloquea el botón y devuelve una advertencia pidiendo plan Premium. |
| **RF-NEW-10** | Reproducción Offline | Alta | El sistema debe permitir reproducir el contenido descargado localmente utilizando un Service Worker que intercepte las peticiones del reproductor de video cuando no haya conexión de red. | Al apagar el internet, el reproductor de video sigue funcionando al reproducir títulos previamente descargados desde IndexedDB. |

---

## 2. Requerimientos No Funcionales (RNF)

Estos dictan cómo debe comportarse el sistema. Una especificación cuantitativa de atributos de calidad con métricas objetivas basadas en las restricciones arquitectónicas.

| Código | Nombre | Prioridad | Descripción | Criterio de Aceptación |
| :--- | :--- | :--- | :--- | :--- |
| **RNF-NEW-01** | Latencia de WebSocket en Sincronización | Alta | El retraso de comunicación (latencia) entre los eventos de reproducción de los integrantes de una Watch Party a través del servidor WebSocket del gateway no debe exceder los 500 ms (p95). | Tiempos de retardo de sincronización inferiores a 500 ms en pruebas de estrés de red con 50 participantes concurrentes en una misma sala. |
| **RNF-NEW-02** | Seguridad del PIN Parental | Alta | El PIN de control parental debe almacenarse utilizando hashing seguro en la base de datos y validarse en los servicios de perfiles de forma aislada. | El PIN no se guarda en texto plano y se transmite de forma cifrada (HTTPS/gRPC) en todas las llamadas. |
| **RNF-NEW-03** | Cifrado y Almacenamiento Local (Offline) | Alta | El contenido descargado localmente en IndexedDB no debe ser accesible ni reproducible directamente desde el explorador de archivos del sistema operativo; debe almacenarse fragmentado y cifrado por el navegador. | Intentar extraer el video desde la consola de almacenamiento del navegador solo devuelve buffers binarios fragmentados/cifrados no reproducibles externamente. |
| **RNF-NEW-04** | Tiempo de Respuesta de Recomendaciones | Alta | La generación de las recomendaciones de películas "Recomendados para ti" en la pantalla de inicio del perfil del usuario debe cargarse en menos de 400 ms. | Pruebas de API Gateway con listados de recomendaciones dinámicas devuelven la respuesta en menos de 400 ms. |

---

## 3. Casos de Uso Expandidos

---

### CU-NEW-01: Generar Recomendaciones Personalizadas
| Atributo | Descripción |
| :--- | :--- |
| **Nombre** | Generar Recomendaciones Personalizadas |
| **Actor Principal** | Perfil de Usuario |
| **Precondiciones** | El Perfil debe tener historial de reproducción previo o calificaciones registradas en la base de datos. |
| **Flujo Principal** | 1. El Perfil accede a la pantalla de inicio de Quetxal TV.<br>2. El sistema (Gateway) detecta la solicitud y llama al microservicio de Catálogo.<br>3. El microservicio de Catálogo consulta el historial de reproducción de dicho perfil y sus valoraciones previas.<br>4. El algoritmo de Filtrado Colaborativo calcula el score de afinidad de los títulos de la base de datos.<br>5. El sistema filtra e identifica los 10 contenidos recomendados con mayor afinidad.<br>6. El sistema retorna el catálogo y renderiza en la sección "Recomendados para ti". |
| **Flujos Alternativos** | **3a. Usuario nuevo / Sin historial:** Si el perfil no cuenta con historial de reproducciones ni calificaciones, el sistema selecciona las películas con mejores calificaciones globales de la plataforma y las muestra en la sección. |
| **Flujos de Excepción** | **3b. Fallo en el motor gRPC:** Si el motor de recomendaciones o la base de datos no responden, el sistema responde con una lista por defecto de títulos populares para no bloquear la carga de la cartelera principal. |
| **Postcondiciones** | Se visualiza la sección de recomendados personalizada y el usuario puede seleccionar cualquier título para reproducirlo. |

---

### CU-NEW-02: Restringir Reproducción por Control Parental
| Atributo | Descripción |
| :--- | :--- |
| **Nombre** | Restringir Reproducción por Control Parental |
| **Actor Principal** | Perfil Infantil / Usuario de la Cuenta |
| **Precondiciones** | El perfil actual debe estar configurado como perfil infantil y tener un PIN de 4 dígitos configurado. |
| **Flujo Principal** | 1. El Perfil Infantil selecciona un título del catálogo para reproducirlo.<br>2. El sistema comprueba la clasificación de edad del contenido seleccionado.<br>3. El sistema identifica que el contenido tiene una clasificación restrictiva (ej. PG-13, R) y que el perfil actual es infantil.<br>4. El sistema bloquea el cargado de reproducción de video y despliega un modal solicitando el PIN de control parental de 4 dígitos.<br>5. El usuario (padre) ingresa el PIN correcto.<br>6. El sistema valida el PIN de forma segura.<br>7. El modal se cierra y el reproductor de video inicia la transmisión del contenido. |
| **Flujos Alternativos** | **5a. Cancelar ingreso de PIN:** El usuario selecciona cancelar en el modal de PIN. El modal se cierra, la reproducción no se inicia y el usuario regresa a la pantalla de detalle del catálogo. |
| **Flujos de Excepción** | **5b. PIN Incorrecto:** El usuario ingresa un PIN erróneo. El sistema muestra un mensaje de advertencia indicando que el PIN es inválido, mantiene bloqueada la reproducción y permite reintentar el ingreso. |
| **Postcondiciones** | El contenido protegido se reproduce únicamente si se valida el PIN de seguridad correcto. |

---

### CU-NEW-03: Iniciar y Sincronizar Watch Party
| Atributo | Descripción |
| :--- | :--- |
| **Nombre** | Iniciar y Sincronizar Watch Party |
| **Actor Principal** | Usuario Premium (Creador) / Usuario Invitado (Participante) |
| **Precondiciones** | El creador debe tener una suscripción de Plan Premium activa y sesión iniciada. |
| **Flujo Principal** | 1. El Usuario Premium selecciona una película y hace clic en "Crear Watch Party".<br>2. El sistema se conecta al WebSocket Server del gateway, genera una sala con un ID único y la vincula al video.<br>3. El sistema muestra al creador el código de invitación para compartir con otros usuarios.<br>4. El Usuario Invitado ingresa el código de sala en su interfaz y selecciona "Unirse".<br>5. El WebSocket Server del gateway procesa la unión de manera bidireccional, agrega al invitado a la lista de participantes y notifica al creador.<br>6. Cuando el creador interactúa con el reproductor (Pausa, Play, o desplaza la barra de tiempo), el sistema captura la acción.<br>7. El WebSocket Server replica y envía la acción a todos los participantes en tiempo real, sincronizando el estado del reproductor. |
| **Flujos Alternativos** | **4a. El creador abandona la sala:** Si el creador abandona la sala, el WebSocket Server cierra la sesión de Watch Party automáticamente y notifica a todos los participantes.<br>**6a. Invitado intenta controlar el playback:** Si el Invitado intenta reproducir, pausar o adelantar el video, su acción es ignorada o no se propaga al creador, manteniendo el control exclusivo en el reproductor del Creador de la sala. |
| **Flujos de Excepción** | **4b. Código de sala inválido:** El invitado ingresa un código inexistente o expirado. El sistema muestra un mensaje de error y no le permite unirse a la sala de reproducción. |
| **Postcondiciones** | Los participantes visualizan el video en sincronización estricta controlada por el creador. |

---

### CU-NEW-04: Descargar y Reproducir Video Offline
| Atributo | Descripción |
| :--- | :--- |
| **Nombre** | Descargar y Reproducir Video Offline |
| **Actor Principal** | Usuario Premium |
| **Precondiciones** | El usuario debe estar autenticado con un plan PREMIUM activo. |
| **Flujo Principal** | 1. El Usuario selecciona un título de catálogo y presiona el botón "Descargar".<br>2. El sistema valida los privilegios del plan de suscripción del usuario (PREMIUM).<br>3. El sistema inicia la descarga segmentada y encriptada de los fragmentos del video a través del Service Worker, visualizando el porcentaje progresivo.<br>4. El Service Worker almacena los metadatos y los blobs binarios del video en la base de datos IndexedDB local del navegador.<br>5. Al llegar al 100%, la interfaz marca el título como "Borrar descarga".<br>6. El usuario desconecta el dispositivo de la red (Offline) e intenta reproducir el título descargado.<br>7. El Service Worker intercepta la petición de video y sirve los fragmentos directamente desde IndexedDB de manera local.<br>8. El video se reproduce correctamente en el cliente sin conectividad. |
| **Flujos Alternativos** | **2a. Plan no autorizado:** El usuario intenta descargar con un plan Básico o Estándar. El sistema muestra un mensaje de advertencia indicando que necesita el plan Premium. |
| **Flujos de Excepción** | **3b. Almacenamiento local insuficiente:** El almacenamiento del navegador está lleno. El sistema aborta la descarga, borra los fragmentos temporales y notifica al usuario del espacio insuficiente. |
| **Postcondiciones** | El video queda almacenado localmente en IndexedDB y el usuario puede visualizarlo offline o liberarlo pulsando "Borrar descarga". |
