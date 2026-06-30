# Documentación del Algoritmo de Recomendación y Justificación Arquitectónica

Este documento describe la base teórica, el diseño matemático/lógico y la implementación del motor de recomendaciones personalizadas de **Quetxal TV**, alineándose con los modelos de recomendación utilizados por **Netflix** y justificando sus decisiones de diseño en la arquitectura de microservicios.

---

## 1. Explicación Teórica y Relación con el Modelo de Netflix

Netflix no utiliza un único algoritmo para generar su página de inicio, sino un ecosistema de sistemas de recomendación especializados que cooperan entre sí. Para la sección **"Recomendados para ti"** de Quetxal TV, nos hemos inspirado y adaptado dos de los principales enfoques del modelo de Netflix:

1. **Personalized Video Ranker (PVR):** Este modelo filtra el catálogo general y ordena los títulos según las características individuales de cada perfil (géneros y categorías preferidas), ofreciendo una cartelera totalmente personalizada en lugar de una lista genérica.
2. **Video-to-Video Similarity ("Because You Watched..."):** Consiste en recomendar contenidos similares a los que el usuario ha consumido recientemente. Nuestro algoritmo toma los elementos del historial de reproducción reciente (`recent_content_ids`) como la señal primordial para definir los gustos inmediatos del usuario.
3. **Popularidad e Interacciones Mixtas:** El sistema de Netflix combina el comportamiento implícito (lo que el usuario ve de principio a fin, modelado aquí por el historial de reproducción) y el comportamiento explícito (las valoraciones activas). Nuestro motor procesa ambos flujos de datos e integra el porcentaje de recomendación global del título como un factor secundario de ordenamiento (similar al ranking Top-N de Netflix).

### Justificación del Enfoque Seleccionado:
Se eligió una aproximación híbrida **Basada en Contenido** combinada con **Popularidad Global**:
* **Mitigación del Cold Start (Arranque en Frío):** El filtrado colaborativo puro requiere una matriz densa de calificaciones cruzadas de miles de usuarios. Al basarnos en las características (géneros y categorías) del contenido y en el historial individual del perfil, el sistema puede sugerir contenido relevante desde el primer día que un usuario ve o califica un solo video.
* **Pertinencia Temporal:** Los intereses de un usuario cambian rápidamente. Darle mayor peso al historial de reproducción reciente permite que el motor se adapte de inmediato al "mood" actual del perfil.

---

## 2. Diseño del Modelo Matemático y Lógico

El motor de recomendación opera en tres etapas: construcción del perfil de afinidad, cálculo del puntaje de candidatos y filtrado/ordenación.

### Definición de Variables y Conjuntos:
* Sean $G$ el conjunto de todos los géneros del catálogo y $C$ el conjunto de todas las categorías.
* Para cada contenido $i$, definimos $G_i \subseteq G$ como sus géneros y $C_i \subseteq C$ como sus categorías.
* Sea $R = (r_0, r_1, \dots, r_{n-1})$ la secuencia ordenada del historial reciente del perfil, donde $r_0$ es el contenido visto más recientemente y $n$ es la longitud del historial.
* Sea $V = \{v_1, v_2, \dots, v_m\}$ el conjunto de contenidos calificados explícitamente por el perfil.
* Sean $w_g \in \mathbb{R}$ y $w_c \in \mathbb{R}$ los pesos acumulados de preferencia para el género $g \in G$ y categoría $c \in C$, respectivamente.

---

### Etapa A: Construcción del Perfil de Afinidad ($U$)

Inicialmente, las preferencias del usuario se inicializan en cero:
$$w_g = 0 \quad \forall g \in G$$
$$w_c = 0 \quad \forall c \in C$$

#### 1. Peso por Historial de Reproducción Reciente (Señal Implícita con Decaimiento Temporal)
Para cada contenido $r_k \in R$ en la posición $k$ (donde $k=0$ es el más reciente), se calcula un peso decreciente $W_{rec}(k)$ para priorizar los gustos actuales sobre los antiguos:
$$W_{rec}(k) = \max(3.0 - 0.35 \cdot k, 1.0)$$

Los géneros y categorías del contenido $r_k$ acumulan dicho peso:
$$w_g \leftarrow w_g + W_{rec}(k) \quad \forall g \in G_{r_k}$$
$$w_c \leftarrow w_c + W_{rec}(k) \quad \forall c \in C_{r_k}$$

#### 2. Peso por Calificaciones del Perfil (Señal Explícita)
Para cada contenido calificado $v \in V$:
* **Calificación por Estrellas ($s \in \{1, 2, 3, 4, 5\}$):** Se aplica una transformación lineal para centrar la señal en el valor neutral (3 estrellas) y penalizar o premiar de forma ponderada:
  $$W_{rate}(v) = \frac{s - 3}{2} \cdot 2.5$$
  *(De esta forma, 5 estrellas añaden $+2.5$ de peso, 3 estrellas actúan neutro con $0.0$ de peso, y 1 estrella penaliza fuertemente con $-2.5$)*

* **Calificación por Pulgar ($rec \in \{\text{True}, \text{False}\}$):**
  $$W_{rate}(v) = \begin{cases} 2.5 & \text{si } rec = \text{True} \\ -2.0 & \text{si } rec = \text{False} \end{cases}$$

Los géneros y categorías del contenido calificado $v$ modifican el acumulador:
$$w_g \leftarrow w_g + W_{rate}(v) \quad \forall g \in G_v$$
$$w_c \leftarrow w_c + W_{rate}(v) \quad \forall c \in C_v$$

---

### Etapa B: Cálculo del Puntaje de Candidatos

Sea $k$ un contenido candidato del catálogo publicado disponible para recomendación.

#### 1. Puntaje de Preferencia Ponderado ($S_{pref}$)
Se calcula la coincidencia de los géneros y categorías del candidato contra el perfil acumulado del usuario. Los géneros reciben una mayor ponderación ($0.45$) que las categorías ($0.25$) debido a su mayor poder descriptivo del tipo de historia:
$$S_{pref}(k) = 0.45 \sum_{g \in G_k} w_g + 0.25 \sum_{c \in C_k} w_c$$

#### 2. Puntaje Final Personalizado ($S_{final}$)
Para evitar burbujas de filtro absolutas e integrar tendencias generales de la plataforma, se añade el porcentaje global de aceptación de la comunidad ($P_{global}(k) \in [0, 100]$) normalizado:
$$S_{final}(k) = S_{pref}(k) + \frac{P_{global}(k)}{100}$$

---

### Etapa C: Filtros y Ordenación

Para asegurar una experiencia de usuario de calidad, el motor filtra el catálogo candidato aplicando las siguientes restricciones lógicas:
1. **Exclusión de Ya Vistos/Calificados:** El contenido no debe haber sido consumido recientemente ni calificado por el perfil:
   $$k \notin R \quad \land \quad k \notin V$$
2. **Coincidencia Mínima Obligatoria:** Para evitar recomendar un título puramente popular sin relación con los gustos del usuario, se exige afinidad positiva:
   $$S_{pref}(k) > 0$$
3. **Puntaje Final Positivo:** Se descartan candidatos con score nulo o negativo (causado por fuertes penalizaciones de malas calificaciones):
   $$S_{final}(k) > 0$$

Los candidatos que superan estos filtros son ordenados de forma descendente utilizando una clave de ordenamiento compuesta:
$$\text{ClaveOrden}(k) = \langle S_{final}(k), P_{global}(k), \text{Title}_{lex}(k) \rangle$$

*(Se prioriza el score personalizado, luego la popularidad global como criterio de desempate, y finalmente se ordena alfabéticamente por título de forma ascendente).*

---

## 3. Modelado y Justificación Arquitectónica

El motor de recomendaciones está plenamente integrado en el ecosistema descentralizado de microservicios de Quetxal TV. A continuación se presenta el flujo de datos y se justifican las decisiones de diseño arquitectónico.

### Diagrama de Flujo y Componentes (gRPC + HTTP)

```
[ Frontend (React) ] 
       │ 
       │ HTTP GET /catalog/recommendations/for-you (con JWT y x-profile-id)
       ▼
[ API Gateway (NestJS) ]
       │
       ├─► [ Playback Service (NestJS) ] -- (gRPC: GetRecentPlayback)
       │     Descubre recent_content_ids del perfil en base a reproducciones reales.
       │
       └─► [ Catalog & Rating Service (Python) ] -- (gRPC: GetPersonalizedRecommendations)
             Recibe recent_content_ids y profile_id. Ejecuta la lógica matemática del motor.
             │
             └─► Base de Datos (PostgreSQL)
                   Consulta calificaciones del perfil y candidatos publicados mediante la vista optimizada.
```

### Justificaciones de Diseño Arquitectónico:

1. **Poliglotía e idoneidad tecnológica (Python para Datos):** 
   Mientras que el API Gateway se implementa en NestJS por su excelente manejo de E/S concurrente y enrutamiento, el motor de recomendación se aloja en `catalog_rating_service` utilizando **Python**. Python es el estándar industrial para el procesamiento de datos y algoritmos debido a su sintaxis matemática clara, el uso eficiente de diccionarios por defecto (`defaultdict`) y su extensibilidad futura para añadir librerías como *Pandas*, *NumPy* o modelos de Machine Learning (ej. *Scikit-Learn*).
2. **Comunicación de baja latencia con gRPC:** 
   El intercambio de datos del historial (arreglos de IDs) entre el Gateway y los microservicios se realiza mediante gRPC sobre HTTP/2. Esto evita la sobrecarga de serialización JSON y reduce la latencia de red, garantizando que el endpoint responda dentro del límite estricto del **RNF-NEW-04 (< 400 ms)**.
3. **Uso de base de datos dedicada y vistas optimizadas:**
   Los candidatos se obtienen de la vista SQL `vw_catalogo_publicado`. Esto aísla la lógica de publicación (evitando que películas en borrador o deshabilitadas sean recomendadas) y pre-calcula los porcentajes globales de recomendación, reduciendo las uniones (joins) complejas en tiempo de ejecución.
4. **Resiliencia (Graceful Degradation):**
   Si el perfil es totalmente nuevo (no tiene historial en `playback_service` ni calificaciones en la base de datos), el sistema del Gateway o el servicio no "inventan" datos espurios que degraden la precisión, sino que el frontend oculta elegantemente la sección o muestra la cartelera general popular. Esto previene errores de ejecución y mantiene limpia la UI.

---

## 4. Detalles de Implementación en Código

### Contrato gRPC (`proto/catalog_rating.proto`)

El contrato define los tipos de datos estrictos para invocar el motor:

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

### Lógica Core en Python (`recommendation_service.py`)

A continuación se muestra el fragmento crucial de la clase `RecommendationService` en [recommendation_service.py](file:///home/engel/Escritorio/Github/SA_PROYECTO_G2/catalog_rating_service/app/domain/recommendation_service.py#L12-L71) que implementa el modelo lógico y matemático descrito:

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

        # Consultas optimizadas al repositorio
        recent_items = self.catalog_repository.list_contents_by_ids(recent_ids)
        rated_items = self.catalog_repository.list_profile_rated_content(profile_id)
        candidates = self.catalog_repository.list_recommendation_candidates()

        if not candidates:
            return {"items": []}

        # Conjunto para excluir contenidos ya consumidos
        interacted_ids = {item["content_id"] for item in recent_items + rated_items}
        genre_weights: dict[str, float] = defaultdict(float)
        category_weights: dict[str, float] = defaultdict(float)

        # Si no hay historial ni calificaciones, se retorna vacío (evita falsas sugerencias)
        if not interacted_ids:
            return {"items": []}

        # 1. Procesamiento de historial reciente con decaimiento lineal
        for index, item in enumerate(recent_items):
            weight = max(3.0 - (index * 0.35), 1.0)
            self._accumulate_preferences(item, weight, genre_weights, category_weights)

        # 2. Procesamiento de calificaciones (STARS y THUMBS)
        for item in rated_items:
            weight = self._rating_weight(item)
            self._accumulate_preferences(item, weight, genre_weights, category_weights)

        # 3. Puntuación de candidatos (Fórmula matemática)
        scored_items = [
            (
                self._score_candidate(item, genre_weights, category_weights),
                self._preference_score(item, genre_weights, category_weights),
                item,
            )
            for item in candidates
        ]
        
        # 4. Ordenación por score personalizado, popularidad y título
        scored_items.sort(
            key=lambda item_score: (
                item_score[0],
                float(item_score[2].get("recommendation_percentage") or 0),
                str(item_score[2].get("title") or ""),
            ),
            reverse=True,
        )

        # 5. Filtrado estricto (excluir vistos, requerir score_preferencia > 0 y score_final > 0)
        unseen = [
            item
            for score, preference_score, item in scored_items
            if score > 0 and preference_score > 0 and item["content_id"] not in interacted_ids
        ]
        return {"items": unseen[:normalized_limit]}
```

### Integración en el API Gateway (`catalog.controller.ts`)

El API Gateway en [catalog.controller.ts](file:///home/engel/Escritorio/Github/SA_PROYECTO_G2/gateway/src/catalog/catalog.controller.ts#L127-L149) orquesta la llamada combinando el historial de reproducciones recientes y delegando la recomendación al microservicio de catálogo:

```typescript
  @UseGuards(JwtAuthGuard)
  @Get('catalog/recommendations/for-you')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Obtener seccion personalizada Recomendados para ti' })
  async recommendationsForYou(@Query() query: any, @Req() req: any) {
    const profileId = this.profileId(req, query);
    
    // Obtener historial de reproducciones del servicio de Playback
    const recent = await callGrpc(this.playbackService.getRecentPlayback({ profileId: Number(profileId) }));
    const recentContentIds = Array.isArray(recent?.items)
      ? recent.items.map((item) => item.contentId ?? item.content_id).filter(Boolean)
      : [];

    // Llamar al microservicio de Catálogo con los IDs recopilados
    const result = await callGrpc(this.catalogService.getPersonalizedRecommendations({
      profileId: String(profileId),
      recentContentIds,
      limit: Number(query.limit ?? 10),
    }));

    return {
      sectionTitle: 'Recomendados para ti',
      items: result?.items ?? [],
    };
  }
```

---

## 5. Pruebas de Verificación y Correctitud

Para asegurar el cumplimiento de la lógica matemática del modelo, se implementaron pruebas unitarias integrales en [test_recommendation_service.py](file:///home/engel/Escritorio/Github/SA_PROYECTO_G2/catalog_rating_service/tests/test_recommendation_service.py). Estas cubren los siguientes aspectos:
* `test_recommends_content_matching_recent_history_preferences`: Valida que los títulos recomendados coincidan con el género y categoría del historial reciente.
* `test_uses_positive_ratings_as_preferences`: Verifica que las calificaciones altas de estrellas (ej. 5 estrellas) actúen como un atractor fuerte para contenidos similares.
* `test_excludes_popular_content_without_preference_match`: Comprueba que contenidos muy populares a nivel global ($P_{global}=100$) sean descartados si no tienen coincidencia con las preferencias personales ($S_{pref} \le 0$).
* `test_returns_no_items_when_profile_has_no_signals`: Garantiza la resiliencia devolviendo una lista vacía para perfiles sin interacciones previas.
* `test_negative_rating_blocks_similar_content`: Valida que una calificación negativa (pulgar abajo) penalice y bloquee la recomendación de géneros y categorías no deseados.
