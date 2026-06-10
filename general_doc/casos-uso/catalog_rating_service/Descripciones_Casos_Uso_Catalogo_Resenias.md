# CUN-02: Catalog Rating Service
## Descripciones Textuales de Casos de Uso
**Módulo:** Catálogo, Búsqueda, Detalle y Sistema de Calificaciones  
**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026

---

## Tabla de Contenidos

- [Diagramas de Casos de Uso](#diagramas-de-casos-de-uso)
- [NIVEL 3 — Sub-procesos de Negocio](#nivel-3--sub-procesos-de-negocio)
  - [L3-1 — Gestionar Catálogo, Búsqueda y Detalle](#l3-1--gestionar-catálogo-búsqueda-y-detalle)
  - [L3-2 — Gestionar Calificaciones y Recomendaciones](#l3-2--gestionar-calificaciones-y-recomendaciones)
- [NIVEL 4 — Casos de Uso del Negocio](#nivel-4--casos-de-uso-del-negocio)
  - [UC-CAT-01 — Consultar Catálogo](#uc-cat-01--consultar-catálogo)
  - [UC-CAT-02 — Buscar Contenido](#uc-cat-02--buscar-contenido)
  - [UC-CAT-03 — Filtrar Contenido](#uc-cat-03--filtrar-contenido)
  - [UC-CAT-04 — Ver Detalle de Contenido](#uc-cat-04--ver-detalle-de-contenido)
  - [UC-RAT-01 — Calificar Contenido](#uc-rat-01--calificar-contenido)
  - [UC-RAT-02 — Calificar con Estrellas](#uc-rat-02--calificar-con-estrellas)
  - [UC-RAT-03 — Pulgar Arriba / Abajo](#uc-rat-03--pulgar-arriba--abajo)
  - [UC-RAT-04 — Consultar Porcentaje Global](#uc-rat-04--consultar-porcentaje-global)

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

### Diagrama 1 — Módulo de Búsqueda y Catálogo

![Módulo de Búsqueda](Modulo de busqueda.drawio.png)

---

### Diagrama 2 — Calificaciones Dinámicas

![Calificaciones Dinámicas](Calificaciones dinamicas.drawio.png)

---

### Diagrama 3 — Matriz de Trazabilidad — Catálogo

![Matriz Trazabilidad Catálogo](Matriz_Trazabilidad_Catalogo.png)

---

### Diagrama 4 — Matriz de Trazabilidad — Reseñas

![Matriz Trazabilidad Reseñas](Matriz_Trazabilidad_Resenias.png)

---

## NIVEL 3 — Sub-procesos de Negocio

---

## [L3-1] Gestionar Catálogo, Búsqueda y Detalle

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-1</th>
    <th class="header-azul" colspan="3">Gestionar Catálogo, Búsqueda y Detalle</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV expone el catálogo de contenido multimedia a los usuarios. Abarca la consulta del listado general usando una vista de cartelera optimizada, la búsqueda por texto libre, el filtrado por categoría y género, y la consulta del detalle técnico de una película o serie. Cada elemento del catálogo incluye su porcentaje global de recomendación calculado por el módulo de calificaciones. El microservicio está implementado en Python y expone sus operaciones mediante gRPC.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El Catalog Rating Service está en ejecución con conexión a su base de datos. Existe contenido publicado o disponible en el catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza el catálogo, resultados de búsqueda/filtros o detalle de un contenido. El porcentaje global de recomendación se muestra junto a cada elemento consultado.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario ingresa a la sección de catálogo de Quetxal TV.</td>
    <td>La operación ListCatalog consulta la vista de cartelera optimizada y retorna el listado paginado con título, tipo, año, descripción breve y porcentaje de recomendación de cada contenido.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El Usuario ingresa un texto de búsqueda o selecciona filtros de categoría y género.</td>
    <td>La operación SearchContent aplica los criterios (texto, categoría, género, tipo de contenido) sobre el catálogo disponible y retorna los resultados que coinciden, con los mismos campos básicos más el porcentaje de recomendación.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>El Usuario selecciona un contenido del listado para ver su ficha técnica completa.</td>
    <td>La operación GetContentDetail retorna título, descripción, tipo, duración, año, clasificación, categorías, géneros, reparto y porcentaje global de recomendación del contenido seleccionado.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>El Usuario consulta el porcentaje de recomendación de un contenido específico.</td>
    <td>La operación GetRecommendation ejecuta la función de base de datos que calcula el porcentaje global y retorna el valor actualizado.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>No hay contenido publicado o la búsqueda no retorna resultados.</td>
    <td>La operación retorna una lista vacía sin error. El cliente muestra el estado vacío correspondiente.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>Error de base de datos al consultar el catálogo.</td>
    <td>El servicio retorna error gRPC INTERNAL con respuesta controlada sin exponer detalles internos de la base de datos.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">ListCatalog, SearchContent y GetContentDetail deben retornar en menos de 2 segundos (p95) bajo carga normal. GetRecommendation debe retornar en menos de 1 segundo por contenido (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. ListCatalog y SearchContent se ejecutan en cada visita del usuario a la sección de catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica — Es el núcleo de la experiencia de descubrimiento de contenido de la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Se descompone en UC-CAT-01 (Consultar Catálogo), UC-CAT-02 (Buscar), UC-CAT-03 (Filtrar) y UC-CAT-04 (Ver Detalle). El catálogo utiliza una vista de base de datos para simplificar y optimizar la consulta de cartelera (RF-CAT-03). Las consultas soportan paginación (RF-CAT-12).</td>
  </tr>
</table>

---

## [L3-2] Gestionar Calificaciones y Recomendaciones

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">L3-2</th>
    <th class="header-azul" colspan="3">Gestionar Calificaciones y Recomendaciones</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Sub-proceso mediante el cual Quetxal TV permite a los usuarios calificar el contenido multimedia que han visto, ya sea mediante estrellas (1–5) o pulgar arriba/abajo. El sistema garantiza una única calificación vigente por perfil y contenido, actualizando la existente si el usuario ya había calificado previamente. Tras cada calificación, se recalcula el porcentaje global de recomendación mediante una función de base de datos. Toda la lógica está aislada del módulo de catálogo aunque ambos residen en el mismo microservicio.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor (con perfil activo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa y perfil seleccionado. El profileId es propagado por el API Gateway en el header o JWT. El contenido a calificar existe y está disponible.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La calificación del perfil queda registrada o actualizada. El porcentaje global de recomendación del contenido refleja la nueva valoración de la comunidad.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario selecciona calificar un contenido desde el detalle o el catálogo.</td>
    <td>La operación RateContent recibe el profileId, contentId, ratingType (1=estrellas, 2=pulgar) y el valor correspondiente.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El servicio verifica si existe una calificación previa del perfil para ese contenido. Si existe, la actualiza; si no, la crea. Registra fecha de creación o actualización según corresponda.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio invoca la función de base de datos que recalcula el porcentaje global de recomendación del contenido a partir del agregado de todas las calificaciones vigentes y retorna confirmación con el nuevo porcentaje.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El perfil no está autenticado o el profileId es inválido.</td>
    <td>El servicio retorna error UNAUTHENTICATED. No se registra ninguna calificación ni se modifica el porcentaje global.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El valor de calificación está fuera del rango permitido (ej. estrellas fuera de 1–5).</td>
    <td>El servicio retorna error INVALID_ARGUMENT con mensaje descriptivo. No se persiste ningún cambio.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">RateContent debe completarse en menos de 2 segundos (p95). El cálculo del porcentaje global debe ejecutarse en menos de 1 segundo por contenido (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta cuando un usuario decide calificar un contenido que ha visto.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — El sistema de calificaciones es el motor de recomendación de la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Se descompone en UC-RAT-01 (Calificar Contenido), UC-RAT-02 (Estrellas), UC-RAT-03 (Pulgar) y UC-RAT-04 (Consultar % Global). La función de BD que calcula el porcentaje global implementa RF-RES-16. La lógica de calificación está separada de la de catálogo aunque ambas estén en el mismo microservicio (RF-RES-15).</td>
  </tr>
</table>

---

## NIVEL 4 — Casos de Uso del Negocio

---

## [UC-CAT-01] Consultar Catálogo

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-CAT-01</th>
    <th class="header-azul" colspan="3">Consultar Catálogo</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Retorna el listado general de películas y series disponibles en la plataforma, ordenado y paginado. Cada elemento incluye información básica y el porcentaje global de recomendación. La consulta se ejecuta sobre una vista de base de datos optimizada para minimizar la complejidad en la capa de aplicación.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario accede a la plataforma. Existe contenido publicado o disponible en el catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza el catálogo general paginado con la información básica de cada contenido y su porcentaje de recomendación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario ingresa a la sección de catálogo o cartelera de Quetxal TV.</td>
    <td>El frontend solicita al API Gateway la lista del catálogo con parámetros de paginación y orden.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC ListCatalog del Catalog Rating Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio consulta la vista de cartelera filtrada por contenido disponible, aplicando paginación y orden según los parámetros recibidos.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio retorna la lista con título, tipo, año, descripción breve y porcentaje de recomendación de cada elemento. El usuario puede explorar, buscar, filtrar o seleccionar un contenido para ver su detalle.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>No hay contenido publicado en el catálogo.</td>
    <td>El servicio retorna una lista vacía. El cliente muestra un estado vacío informativo sin error.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta debe retornar en menos de 2 segundos (p95) bajo carga normal.</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Muy alta. Se ejecuta en cada visita al catálogo.</td>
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
    <td colspan="3">Relacionado con RF-CAT-01 a RF-CAT-04. Utiliza la vista de cartelera optimizada (RF-CAT-03). Solo muestra contenido publicado/disponible (RF-CAT-02). Soporta paginación (RF-CAT-12) y ordenamiento por título o año.</td>
  </tr>
</table>

---

## [UC-CAT-02] Buscar Contenido

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-CAT-02</th>
    <th class="header-azul" colspan="3">Buscar Contenido</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario buscar contenido en el catálogo ingresando texto libre (título o palabra clave). Los resultados muestran la misma información básica que el catálogo general, filtrada por el criterio de búsqueda ingresado. Puede combinarse con filtros de categoría o género.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario se encuentra dentro de la plataforma y tiene acceso al catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza los resultados de búsqueda relacionados con el criterio ingresado.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario escribe el título o palabra clave en el campo de búsqueda.</td>
    <td>El frontend envía la solicitud al API Gateway con el texto de búsqueda y parámetros de paginación.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC SearchContent con los parámetros: query, category, genre, contentType, pagination y sortOrder.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio aplica los criterios sobre el catálogo disponible, filtrando por texto en título y descripción, y por los filtros adicionales si fueron indicados.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio retorna los resultados paginados. El usuario puede seleccionar un resultado para ver su detalle o modificar el criterio de búsqueda.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El criterio de búsqueda no coincide con ningún contenido disponible.</td>
    <td>El servicio retorna una lista vacía. El cliente informa al usuario que no se encontraron resultados.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La búsqueda debe retornar en menos de 2 segundos (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Los usuarios utilizan la búsqueda frecuentemente para encontrar contenido específico.</td>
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
    <td colspan="3">Relacionado con RF-CAT-05 a RF-CAT-10. Soporta combinación de criterios texto + categoría + género (RF-CAT-08). Solo muestra contenido disponible en resultados (RF-CAT-09). Soporta paginación (RF-CAT-12).</td>
  </tr>
</table>

---

## [UC-CAT-03] Filtrar Contenido

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-CAT-03</th>
    <th class="header-azul" colspan="3">Filtrar Contenido</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario reducir el catálogo mostrado aplicando filtros por categoría, género o tipo de contenido (película/serie). Los filtros pueden combinarse entre sí y con texto de búsqueda para obtener resultados más específicos.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario se encuentra en el catálogo. Existen categorías o géneros disponibles en el sistema.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza un catálogo reducido según los filtros aplicados.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario revisa las opciones de filtrado disponibles en el catálogo.</td>
    <td>El frontend presenta las categorías, géneros y tipos de contenido disponibles.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>El Usuario selecciona una categoría, un género o una combinación de ambos.</td>
    <td>El frontend envía la solicitud al API Gateway con los filtros seleccionados.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC SearchContent pasando los filtros como parámetros (category, genre, contentType).</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio aplica los filtros sobre el catálogo disponible y retorna los resultados paginados. El usuario puede cambiar filtros, limpiarlos o seleccionar un contenido para ver su detalle.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>Los filtros aplicados no tienen contenido asociado.</td>
    <td>El servicio retorna una lista vacía. El cliente informa que no se encontraron resultados con esos filtros.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta filtrada debe retornar en menos de 2 segundos (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta cuando el usuario desea explorar contenido por categoría o género específico.</td>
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
    <td colspan="3">Relacionado con RF-CAT-06 a RF-CAT-10. El filtrado comparte el mismo método gRPC SearchContent que la búsqueda por texto. Los filtros pueden combinarse (RF-CAT-08). Solo muestra contenido publicado/disponible (RF-CAT-09).</td>
  </tr>
</table>

---

## [UC-CAT-04] Ver Detalle de Contenido

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-CAT-04</th>
    <th class="header-azul" colspan="3">Ver Detalle de Contenido</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Muestra la ficha técnica completa de una película o serie seleccionada por el usuario. Incluye todos los metadatos disponibles del contenido: título, descripción, tipo, duración, año, clasificación, categorías, géneros, reparto y porcentaje global de recomendación.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario encontró un contenido de interés desde el catálogo, búsqueda o filtros. El contentId del contenido seleccionado existe en el sistema.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza la información completa del contenido seleccionado y puede decidir calificarlo, reproducirlo o regresar al catálogo.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario selecciona un contenido del catálogo, búsqueda o filtros.</td>
    <td>El frontend envía el contentId al API Gateway para consultar el detalle.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC GetContentDetail con el contentId.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio consulta la base de datos y retorna la ficha técnica completa: título, descripción, tipo, duración, año, clasificación, categorías, géneros y reparto.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio también retorna el porcentaje global de recomendación obtenido de la función de BD. El cliente presenta la vista de detalle completa al usuario.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El contentId no existe o el contenido ya no está disponible.</td>
    <td>El servicio retorna error NOT_FOUND. El cliente muestra mensaje de contenido no disponible.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La consulta debe retornar en menos de 2 segundos (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se ejecuta cada vez que un usuario explora el detalle de un contenido.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Crítica — Es el punto donde el usuario decide si quiere ver el contenido.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-CAT-11 a RF-CAT-18. Diferencia películas (contenido unitario con duración) de series (con temporadas y capítulos). Si el contenido no tiene reparto registrado, retorna el resto de la ficha disponible.</td>
  </tr>
</table>

---

## [UC-RAT-01] Calificar Contenido

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-RAT-01</th>
    <th class="header-azul" colspan="3">Calificar Contenido</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Permite al usuario registrar su valoración sobre un contenido multimedia disponible en la plataforma. El sistema soporta dos métodos de calificación: por estrellas (1–5) y por pulgar arriba/abajo. Si el perfil ya calificó previamente el mismo contenido, la nueva valoración reemplaza la anterior. Tras registrar o actualizar la calificación, el porcentaje global de recomendación se recalcula automáticamente.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor (con perfil activo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario tiene sesión activa y perfil seleccionado. El profileId es propagado por el API Gateway. El contenido a calificar existe y está disponible.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La calificación queda registrada o actualizada para el perfil activo. El porcentaje global de recomendación del contenido se actualiza.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="5" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario abre el detalle de un contenido y selecciona el método de calificación (estrellas o pulgar).</td>
    <td>El frontend captura la valoración y envía la solicitud al API Gateway con contentId, profileId, ratingType y el valor correspondiente.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway valida el JWT, extrae el profileId y llama al método gRPC RateContent del Catalog Rating Service.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio verifica que el contenido exista, valida el valor de calificación y determina si es una nueva calificación o una actualización.</td>
  </tr>
  <tr>
    <td class="celda-numero">4</td>
    <td>—</td>
    <td>El servicio persiste la calificación (insert o update), invoca la función de BD para recalcular el porcentaje global y retorna confirmación con el nuevo porcentaje al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="3" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El perfil no está autenticado o el profileId no es válido.</td>
    <td>El servicio retorna error UNAUTHENTICATED. No se registra calificación ni se modifica el porcentaje global.</td>
  </tr>
  <tr>
    <td class="celda-numero">E2</td>
    <td>El valor de calificación está fuera del rango permitido o el tipo de calificación es inválido.</td>
    <td>El servicio retorna error INVALID_ARGUMENT. No se persiste ningún cambio.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">La operación completa (persistencia + recálculo) debe completarse en menos de 2 segundos (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media. Se ejecuta cuando un usuario decide valorar un contenido que ha visto.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Alimenta el motor de recomendación de la plataforma.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-RES-04 a RF-RES-17. Se descompone en UC-RAT-02 (Estrellas) y UC-RAT-03 (Pulgar) como sub-variantes del método de calificación. La unicidad de calificación por perfil/contenido se garantiza en la capa de datos (RF-RES-10).</td>
  </tr>
</table>

---

## [UC-RAT-02] Calificar con Estrellas

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-RAT-02</th>
    <th class="header-azul" colspan="3">Calificar con Estrellas</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Variante del caso de uso de calificación en la que el usuario expresa su valoración seleccionando una cantidad de estrellas en un rango de 1 a 5. Utiliza ratingType=1 en el contrato gRPC.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor (con perfil activo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario se encuentra en el flujo de calificación de un contenido disponible con el método de estrellas seleccionado.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La calificación por estrellas queda registrada o actualizada. El porcentaje global se recalcula incluyendo la nueva valoración.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario elige calificar con estrellas y selecciona la cantidad (1–5).</td>
    <td>El frontend envía ratingType=1 y el valor de estrellas seleccionado al API Gateway.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama a RateContent con los parámetros: contentId, profileId, ratingType=1, stars=N.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio valida que stars esté en el rango [1,5], persiste la calificación y recalcula el porcentaje global. Retorna confirmación al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El valor de estrellas está fuera del rango [1,5].</td>
    <td>El servicio retorna error INVALID_ARGUMENT. No se persiste la calificación.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">Menos de 2 segundos (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media.</td>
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
    <td colspan="3">Relacionado con RF-RES-05 y RNF-RES-12. Variante de UC-RAT-01. El rango válido es de 1 a 5 estrellas. Una calificación de 4 o 5 estrellas puede contribuir positivamente al porcentaje de recomendación según la lógica de la función de BD.</td>
  </tr>
</table>

---

## [UC-RAT-03] Pulgar Arriba / Abajo

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-RAT-03</th>
    <th class="header-azul" colspan="3">Pulgar Arriba / Abajo</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Variante del caso de uso de calificación en la que el usuario expresa una recomendación positiva (pulgar arriba) o negativa (pulgar abajo) sobre un contenido. Utiliza ratingType=2 en el contrato gRPC y el campo recommended (true/false).</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor (con perfil activo)</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El usuario se encuentra en el flujo de calificación con el método de pulgar seleccionado.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">La recomendación positiva o negativa queda registrada o actualizada. El porcentaje global de recomendación se recalcula.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario selecciona pulgar arriba (recomienda) o pulgar abajo (no recomienda).</td>
    <td>El frontend envía ratingType=2 y el valor recommended=true o recommended=false al API Gateway.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama a RateContent con los parámetros: contentId, profileId, ratingType=2, recommended=boolean.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio persiste la recomendación (insert o update), recalcula el porcentaje global y retorna confirmación al cliente.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El campo recommended recibe un valor distinto a true o false.</td>
    <td>El servicio retorna error INVALID_ARGUMENT. No se registra la calificación.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">Menos de 2 segundos (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Media.</td>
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
    <td colspan="3">Relacionado con RF-RES-06 y RNF-RES-13. Variante de UC-RAT-01. El porcentaje global de recomendación se calcula directamente sobre el ratio de pulgares arriba vs el total de votos de recomendación registrados.</td>
  </tr>
</table>

---

## [UC-RAT-04] Consultar Porcentaje Global

<table class="caso-uso-table">
  <tr>
    <th class="header-azul" style="width: 20%;">UC-RAT-04</th>
    <th class="header-azul" colspan="3">Consultar Porcentaje Global de Recomendación</th>
  </tr>
  <tr>
    <td class="label-gris">Descripción</td>
    <td colspan="3">Retorna el porcentaje global de recomendación de un contenido calculado a partir del agregado de calificaciones de todos los perfiles que lo han valorado. Se muestra junto al contenido en el catálogo, búsqueda, filtros y detalle. El cálculo se realiza mediante una función de base de datos.</td>
  </tr>
  <tr>
    <td class="label-gris">Actores</td>
    <td colspan="3">Usuario / Suscriptor</td>
  </tr>
  <tr>
    <td class="label-gris">Pre condiciones</td>
    <td colspan="3">El contenido identificado por contentId existe en el sistema.</td>
  </tr>
  <tr>
    <td class="label-gris">Post condiciones</td>
    <td colspan="3">El usuario visualiza el porcentaje global de recomendación del contenido consultado. No se modifica ningún dato durante esta operación.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="4" style="vertical-align: top;">Secuencia Normal</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">1</td>
    <td>El Usuario consulta el catálogo, aplica búsqueda/filtros o abre el detalle de un contenido.</td>
    <td>El frontend solicita el porcentaje de recomendación del contentId al API Gateway.</td>
  </tr>
  <tr>
    <td class="celda-numero">2</td>
    <td>—</td>
    <td>El API Gateway llama al método gRPC GetRecommendation con el contentId.</td>
  </tr>
  <tr>
    <td class="celda-numero">3</td>
    <td>—</td>
    <td>El servicio invoca la función de base de datos que calcula el porcentaje global a partir de todas las calificaciones vigentes del contenido y retorna el valor. El frontend muestra el porcentaje junto al contenido.</td>
  </tr>
  <tr>
    <td class="label-gris" rowspan="2" style="vertical-align: top;">Excepciones</td>
    <th class="header-secuencia celda-numero">#</th>
    <th class="header-secuencia celda-accion">Acción (actor)</th>
    <th class="header-secuencia celda-reaccion">Reacción (operación)</th>
  </tr>
  <tr>
    <td class="celda-numero">E1</td>
    <td>El contenido no tiene calificaciones registradas.</td>
    <td>La función de BD retorna 0 o null. El cliente muestra "Sin calificaciones" o 0% según la implementación del frontend.</td>
  </tr>
  <tr>
    <td class="label-gris">Rendimiento</td>
    <td colspan="3">El cálculo debe ejecutarse en menos de 1 segundo por contenido (p95).</td>
  </tr>
  <tr>
    <td class="label-gris">Frecuencia</td>
    <td colspan="3">Alta. Se consulta en cada carga del catálogo, búsqueda, filtros y detalle de contenido.</td>
  </tr>
  <tr>
    <td class="label-gris">Importancia</td>
    <td colspan="3">Alta — Es el indicador principal de calidad percibida por la comunidad.</td>
  </tr>
  <tr>
    <td class="label-gris">Urgencia</td>
    <td colspan="3">Alta.</td>
  </tr>
  <tr>
    <td class="label-gris">Comentarios</td>
    <td colspan="3">Relacionado con RF-RES-01 a RF-RES-03 y RF-RES-15 a RF-RES-16. Operación de solo lectura. La función de base de datos encapsula el cálculo del porcentaje (RF-RES-16) para que no se duplique lógica en el código Python del servicio.</td>
  </tr>
</table>

---

**Proyecto:** Quetxal TV — Software Avanzado, Vacaciones de Junio 2026  
**Fecha:** Junio 2026
