# Documentación del Algoritmo de Recomendación y Justificación Arquitectónica

Este documento describe la base teórica, el diseño matemático y la implementación del motor de recomendaciones personalizadas de Quetzal TV, explicando las decisiones tomadas en el contexto de la arquitectura de microservicios del proyecto.

---

## 1. Relación con el Modelo de Netflix

Netflix no usa un único algoritmo para generar su pantalla de inicio. En cambio, combina varios sistemas especializados que trabajan juntos. Para la sección "Recomendados para ti" de Quetzal TV se tomaron como referencia tres de esos enfoques:

**Personalized Video Ranker (PVR):** en lugar de mostrar la misma lista de títulos a todos los usuarios, este enfoque filtra el catálogo y lo ordena de forma distinta para cada persona según sus géneros y categorías favoritas. El resultado es que cada perfil ve una cartelera construida a partir de sus propios intereses, no una lista genérica.

**Video-to-Video Similarity:** la idea es que si una persona acaba de ver una película de ciencia ficción, probablemente le interesen otras del mismo estilo. El algoritmo toma los títulos que el usuario reprodujo recientemente y los usa como punto de partida para identificar contenidos similares.

**Popularidad e Interacciones Mixtas:** Netflix combina dos tipos de señales. Por un lado, el comportamiento implícito, que es lo que el usuario ve sin decirlo explícitamente, como reproducir un video hasta el final. Por otro lado, el comportamiento explícito, que son las calificaciones activas que el usuario deja. Quetzal TV integra ambas señales y añade como factor secundario el porcentaje de aceptación global de cada título dentro de la plataforma, de forma similar al ranking Top-N de Netflix.

### Por qué se eligió este enfoque:

Se optó por una combinación entre recomendación basada en el contenido y popularidad global por dos razones principales.

La primera es evitar el problema del arranque en frío. Los sistemas que aprenden comparando usuarios entre sí necesitan miles de calificaciones cruzadas para funcionar bien. Al basar el algoritmo en las características del contenido en sí (géneros y categorías) y en el historial individual del perfil, el motor puede hacer sugerencias útiles desde que el usuario ve o califica un solo video.

La segunda razón es la pertinencia temporal. Los intereses de una persona cambian de una semana a otra. Al darle más importancia al historial reciente, el motor se adapta con rapidez al estado de ánimo actual del perfil sin depender de lo que vio hace meses.

---

## 2. Diseño del Modelo Matemático

El motor opera en tres etapas: primero construye un perfil de preferencias del usuario, luego calcula qué tan bien encaja cada título disponible con ese perfil, y finalmente filtra y ordena los resultados.

### Definición de variables:

Antes de entrar a las fórmulas, conviene aclarar qué representa cada símbolo:

- $G$ es el conjunto de todos los géneros del catálogo (por ejemplo: acción, drama, comedia).
- $C$ es el conjunto de todas las categorías del catálogo (por ejemplo: familiar, infantil, thriller).
- Para cada contenido $i$, $G_i$ son sus géneros y $C_i$ sus categorías.
- $R = (r_0, r_1, \dots, r_{n-1})$ es la lista de títulos que el perfil reprodujo recientemente, ordenada del más reciente al más antiguo. $r_0$ es el último que vio.
- $V$ es el conjunto de títulos que el perfil calificó explícitamente (con estrellas o pulgar).
- $w_g$ y $w_c$ son contadores de preferencia acumulada para cada género $g$ y cada categoría $c$. Empiezan en cero y van creciendo o disminuyendo según el comportamiento del usuario.

---

### Etapa A: Construcción del perfil de preferencias

El objetivo de esta etapa es construir un mapa que refleje cuánto le gustan al perfil los distintos géneros y categorías. Se parte de cero y se van sumando o restando puntos en función de lo que el usuario vio y calificó.

$$w_g = 0 \quad \forall g \in G$$
$$w_c = 0 \quad \forall c \in C$$

Todos los géneros y categorías comienzan con preferencia cero.

#### Señal 1: historial de reproducción reciente

Por cada título que el perfil reprodujo recientemente, se calcula un peso que depende de qué tan reciente es esa reproducción:

$$W_{rec}(k) = \max(3.0 - 0.35 \cdot k, \; 1.0)$$

En términos simples: el título más reciente (posición $k=0$) aporta un peso de 3.0 puntos. Cada posición adicional hacia atrás en el historial reduce ese peso en 0.35 puntos. Sin embargo, el peso nunca baja de 1.0, lo que garantiza que incluso los títulos más antiguos del historial siempre sumen algo positivo.

Por ejemplo, el primer título suma 3.0, el segundo suma 2.65, el tercero suma 2.30, y así hasta llegar a un mínimo de 1.0 que se mantiene para el resto.

Ese peso se suma a los géneros y categorías del título reproducido:

$$w_g \leftarrow w_g + W_{rec}(k) \quad \forall g \in G_{r_k}$$
$$w_c \leftarrow w_c + W_{rec}(k) \quad \forall c \in C_{r_k}$$

#### Señal 2: calificaciones explícitas del perfil

Cuando un usuario califica un título activamente, esa calificación también modifica sus preferencias. Dependiendo del tipo de calificación:

**Calificación por estrellas** ($s \in \{1, 2, 3, 4, 5\}$):

$$W_{rate}(v) = \frac{s - 3}{2} \cdot 2.5$$

Esta fórmula transforma la escala de 1 a 5 estrellas en una señal centrada en el cero. Tres estrellas equivale a indiferencia y no suma ni resta nada. Cinco estrellas suma 2.5 puntos, indicando que el usuario quiere ver más contenido similar. Una estrella resta 2.5 puntos, indicando rechazo hacia ese tipo de contenido.

**Calificación por pulgar:**

$$W_{rate}(v) = \begin{cases} 2.5 & \text{si el pulgar es hacia arriba} \\ -2.0 & \text{si el pulgar es hacia abajo} \end{cases}$$

El pulgar hacia arriba suma 2.5 puntos a los géneros y categorías de ese título. El pulgar hacia abajo resta 2.0, penalizando esas características sin ser tan fuerte como una estrella negativa extrema.

En ambos casos, el peso calculado se acumula en los géneros y categorías del título calificado:

$$w_g \leftarrow w_g + W_{rate}(v) \quad \forall g \in G_v$$
$$w_c \leftarrow w_c + W_{rate}(v) \quad \forall c \in C_v$$

---

### Etapa B: Cálculo del puntaje de cada candidato

Una vez construido el perfil de preferencias, se pasa a evaluar cada título disponible en el catálogo como posible recomendación.

#### Puntaje de preferencia ($S_{pref}$):

$$S_{pref}(k) = 0.45 \sum_{g \in G_k} w_g + 0.25 \sum_{c \in C_k} w_c$$

Este puntaje mide qué tanto coincide un título candidato con los gustos acumulados del perfil. Se toman los pesos de preferencia de todos los géneros y categorías del candidato y se suman. Los géneros tienen mayor peso (0.45) que las categorías (0.25) porque el género describe de forma más precisa el tipo de historia que le gusta al usuario.

En términos simples: un candidato de acción y ciencia ficción recibirá la suma de los puntos acumulados en esos dos géneros. Si el usuario ha visto muchas películas de acción, ese género tendrá un peso alto y el candidato obtendrá un puntaje elevado.

#### Puntaje final ($S_{final}$):

$$S_{final}(k) = S_{pref}(k) + \frac{P_{global}(k)}{100}$$

Para evitar que las recomendaciones queden atrapadas en un círculo cerrado de un único tipo de contenido, se suma como factor secundario el porcentaje de aceptación global del título dentro de la plataforma. $P_{global}(k)$ es un número entre 0 y 100 que representa qué tan bien valorado está ese título por el conjunto de todos los usuarios. Se divide entre 100 para que su influencia sea pequeña en comparación con el puntaje personal, funcionando apenas como criterio de desempate entre títulos similares.

---

### Etapa C: Filtrado y ordenación

Antes de entregar los resultados, el motor aplica tres reglas de exclusión para garantizar que las recomendaciones sean relevantes y novedosas:

1. El título no debe aparecer en el historial reciente del perfil ni en su lista de contenidos calificados:
   $$k \notin R \quad \land \quad k \notin V$$
   No tendría sentido recomendar algo que el usuario ya vio o ya calificó.

2. El puntaje de preferencia personal debe ser positivo:
   $$S_{pref}(k) > 0$$
   Si un título no tiene ninguna relación con los géneros o categorías que le interesan al perfil, no debe recomendarse aunque sea muy popular.

3. El puntaje final también debe ser positivo:
   $$S_{final}(k) > 0$$
   Esto descarta títulos que acumularon muchas penalizaciones por calificaciones negativas en géneros afines.

Los títulos que superan estos tres filtros se ordenan usando la siguiente clave compuesta:

$$\text{ClaveOrden}(k) = \langle S_{final}(k), \; P_{global}(k), \; \text{Título}_{alfabético}(k) \rangle$$

El orden de prioridad es: primero el puntaje personalizado (el criterio principal), luego la popularidad global como desempate, y finalmente el título en orden alfabético ascendente si dos candidatos tienen exactamente los mismos valores anteriores.

---

## 3. Integración en la Arquitectura de Microservicios

El motor de recomendaciones está integrado dentro del ecosistema de microservicios de Quetzal TV. A continuación se describe el flujo completo de una solicitud de recomendaciones:

```
[ Frontend (React) ]
       │
       │ HTTP GET /catalog/recommendations/for-you
       │ (con JWT en header y profile-id)
       ▼
[ API Gateway (NestJS) ]
       │
       ├─► [ Playback Service (NestJS) ]
       │     gRPC: GetRecentPlayback
       │     Devuelve los IDs de los últimos títulos reproducidos por el perfil.
       │
       └─► [ Catalog & Rating Service (Python) ]
             gRPC: GetPersonalizedRecommendations
             Recibe los IDs del historial y el ID del perfil.
             Ejecuta todo el cálculo matemático descrito en la sección anterior.
             │
             └─► Base de datos (PostgreSQL)
                   Consulta las calificaciones del perfil y los candidatos
                   publicados a través de la vista optimizada vw_catalogo_publicado.
```

### Justificaciones de diseño:

**Python para el motor de recomendaciones:** el servicio de catálogo y calificaciones usa Python porque es el lenguaje más apropiado para este tipo de procesamiento. Su sintaxis es directa para operar con diccionarios de pesos, listas y cálculos numéricos. Además, si en el futuro se quisiera incorporar librerías de aprendizaje automático como Scikit-Learn o NumPy, Python ya es el estándar para eso sin necesidad de cambiar el stack.

**Comunicación por gRPC:** el intercambio de datos entre el Gateway y los microservicios se hace por gRPC sobre HTTP/2 en lugar de REST con JSON. Esto reduce el tamaño de los mensajes en red y el tiempo de serialización, lo que ayuda a que el endpoint cumpla el requisito de responder en menos de 400 ms (RNF-NEW-04).

**Vista SQL dedicada:** los candidatos se obtienen de la vista `vw_catalogo_publicado`, que ya filtra únicamente los títulos con estado publicado y calcula los porcentajes de aceptación global. Así se evita hacer esas operaciones dentro del código Python en cada solicitud, lo que mejora el rendimiento de las consultas.

**Degradación elegante:** cuando un perfil es completamente nuevo y no tiene historial ni calificaciones, el sistema no fuerza una lista de recomendaciones inventada. En su lugar devuelve una lista vacía y el frontend oculta la sección o muestra el catálogo general. Esto evita que se sugieran títulos sin ninguna base y mantiene la interfaz limpia.

---

## 4. Implementación en Código

### Contrato gRPC:

**Archivo:** [`catalog_rating_service/proto/catalog_rating.proto`](../catalog_rating_service/proto/catalog_rating.proto)

El contrato define los tipos de datos con los que se invoca el motor desde el Gateway:

```protobuf
message PersonalizedRecommendationsRequest {
  string profile_id = 1;
  repeated string recent_content_ids = 2;
  int32 limit = 3;
}

message PersonalizedRecommendationsResponse {
  repeated CatalogItem items = 1;
}
```

El Gateway envía el ID del perfil, la lista de IDs del historial reciente y el límite de resultados. El servicio responde con la lista de títulos recomendados en orden.

### Lógica principal en Python:

**Archivo:** [`catalog_rating_service/app/domain/recommendation_service.py`](../catalog_rating_service/app/domain/recommendation_service.py)

La clase `RecommendationService` implementa todas las etapas descritas en la sección 2:

```python
class RecommendationService:
    def __init__(self, catalog_repository: CatalogRepository | None = None):
        self.catalog_repository = catalog_repository or CatalogRepository()

    def get_personalized_recommendations(
        self,
        profile_id: str,
        recent_content_ids: list[str] | None,
        limit: int | None,
    ) -> dict:
        profile_id = self._validate_profile_id(profile_id)
        normalized_limit = self._validate_limit(limit)
        recent_ids = self._validate_recent_content_ids(recent_content_ids or [])

        # Consultas al repositorio de datos
        recent_items = self.catalog_repository.list_contents_by_ids(recent_ids)
        rated_items = self.catalog_repository.list_profile_rated_content(profile_id)
        candidates = self.catalog_repository.list_recommendation_candidates()

        if not candidates:
            return {"items": []}

        # Conjunto de contenidos ya vistos o calificados que serán excluidos
        interacted_ids = {item["content_id"] for item in recent_items + rated_items}
        genre_weights: dict[str, float] = defaultdict(float)
        category_weights: dict[str, float] = defaultdict(float)

        # Perfil sin interacciones: se devuelve vacío para evitar sugerencias sin base
        if not interacted_ids:
            return {"items": []}

        # Etapa A-1: historial reciente con decaimiento temporal
        for index, item in enumerate(recent_items):
            weight = max(3.0 - (index * 0.35), 1.0)
            self._accumulate_preferences(item, weight, genre_weights, category_weights)

        # Etapa A-2: calificaciones explícitas del perfil
        for item in rated_items:
            weight = self._rating_weight(item)
            self._accumulate_preferences(item, weight, genre_weights, category_weights)

        # Etapa B: puntaje de cada candidato
        scored_items = [
            (
                self._score_candidate(item, genre_weights, category_weights),
                self._preference_score(item, genre_weights, category_weights),
                item,
            )
            for item in candidates
        ]

        # Etapa C-ordenación: puntaje final, popularidad global, título alfabético
        scored_items.sort(
            key=lambda item_score: (
                item_score[0],
                float(item_score[2].get("recommendation_percentage") or 0),
                str(item_score[2].get("title") or ""),
            ),
            reverse=True,
        )

        # Etapa C-filtrado: excluir ya vistos, exigir preferencia positiva y score positivo
        unseen = [
            item
            for score, preference_score, item in scored_items
            if score > 0 and preference_score > 0 and item["content_id"] not in interacted_ids
        ]
        return {"items": unseen[:normalized_limit]}
```

### Orquestación en el Gateway:

**Archivo:** [`gateway/src/catalog/catalog.controller.ts`](../gateway/src/catalog/catalog.controller.ts)

El Gateway coordina las dos llamadas gRPC necesarias: primero obtiene el historial del servicio de Playback y luego invoca al servicio de Catálogo con esa información:

```typescript
@UseGuards(JwtAuthGuard)
@Get('catalog/recommendations/for-you')
@ApiBearerAuth('bearer')
@ApiOperation({ summary: 'Obtener seccion personalizada Recomendados para ti' })
async recommendationsForYou(@Query() query: any, @Req() req: any) {
  const profileId = this.profileId(req, query);

  // Paso 1: obtener historial reciente desde el servicio de Playback
  const recent = await callGrpc(
    this.playbackService.getRecentPlayback({ profileId: Number(profileId) })
  );
  const recentContentIds = Array.isArray(recent?.items)
    ? recent.items.map((item) => item.contentId ?? item.content_id).filter(Boolean)
    : [];

  // Paso 2: enviar historial al servicio de Catálogo para calcular recomendaciones
  const result = await callGrpc(
    this.catalogService.getPersonalizedRecommendations({
      profileId: String(profileId),
      recentContentIds,
      limit: Number(query.limit ?? 10),
    })
  );

  return {
    sectionTitle: 'Recomendados para ti',
    items: result?.items ?? [],
  };
}
```

---

## 5. Pruebas de Verificación

**Archivo:** [`catalog_rating_service/tests/test_recommendation_service.py`](../catalog_rating_service/tests/test_recommendation_service.py)

Se implementaron pruebas unitarias que verifican cada aspecto de la lógica matemática descrita en este documento:

- `test_recommends_content_matching_recent_history_preferences`: verifica que los títulos recomendados compartan género y categoría con el historial reciente del perfil.
- `test_uses_positive_ratings_as_preferences`: comprueba que una calificación alta de estrellas incremente la probabilidad de recomendar contenidos del mismo tipo.
- `test_excludes_popular_content_without_preference_match`: garantiza que un título muy popular a nivel global ($P_{global} = 100$) sea descartado si no tiene relación con los gustos del perfil ($S_{pref} \le 0$).
- `test_returns_no_items_when_profile_has_no_signals`: confirma que el sistema devuelva una lista vacía cuando el perfil no tiene historial ni calificaciones, sin intentar inventar sugerencias.
- `test_negative_rating_blocks_similar_content`: valida que una calificación negativa (pulgar abajo o una estrella) reduzca el peso de los géneros y categorías involucrados, bloqueando la recomendación de contenidos similares.
