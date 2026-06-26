# Documentacion del algoritmo de recomendacion

## Algoritmo seleccionado

Se implemento un algoritmo de **recomendacion basada en contenido**, usando principalmente los generos y categorias del catalogo. La idea es recomendar contenido parecido a lo que el perfil ya vio o califico positivamente.

Se eligio este enfoque porque funciona bien aunque todavia no exista una gran cantidad de usuarios o calificaciones cruzadas. El filtrado colaborativo necesita mas datos para comparar usuarios o items similares; en cambio, este modelo puede trabajar con el historial individual de cada perfil.

## Datos utilizados

El servicio recibe `profile_id`, `recent_content_ids` y `limit`. Con eso consulta:

- Contenido visto recientemente por el perfil.
- Contenido que el perfil ya califico.
- Catalogo publicado disponible para recomendar.

Los candidatos se obtienen desde `vw_catalogo_publicado`, por lo que solo se toma en cuenta contenido publicado. Cada item incluye generos, categorias y `recommendation_percentage`, que representa su aceptacion general.

## Modelo logico

El algoritmo primero construye un perfil de gustos a partir de las interacciones del usuario. Para eso usa dos acumuladores:

- `genre_weights`: peso por genero.
- `category_weights`: peso por categoria.

Cada vez que el perfil ve o califica un contenido, sus generos y categorias suman o restan peso. Si el usuario interactua varias veces con el mismo tipo de contenido, esos atributos se vuelven mas importantes para sus recomendaciones.

El historial reciente pesa mas porque representa mejor el interes actual del usuario. En el codigo, los contenidos recientes se recorren en orden y se les asigna un peso que va bajando segun su posicion:

```text
peso_reciente = max(3.0 - (posicion * 0.35), 1.0)
```

Esto hace que lo mas reciente tenga mayor impacto, pero sin ignorar por completo elementos anteriores del historial.

Las calificaciones tambien modifican los pesos. Para calificaciones por estrellas se usa:

```text
peso_estrellas = ((estrellas - 3) / 2) * 2.5
```

Con esa formula, 5 estrellas suman bastante peso, 3 estrellas quedan como una senal casi neutra y 1 o 2 estrellas restan peso. Para calificaciones tipo pulgar, el pulgar arriba suma `+2.5` y el pulgar abajo resta `-2.0`. Esto permite que el sistema no solo aprenda lo que le gusta al perfil, sino tambien lo que debe evitar recomendar.

## Calculo del puntaje

Cuando ya se tiene el perfil de gustos, cada candidato del catalogo recibe un puntaje segun que tanto coincide con los generos y categorias acumulados:

```text
preference_score = (suma_pesos_generos * 0.45) + (suma_pesos_categorias * 0.25)
```

Los generos tienen mas peso porque describen mejor el tipo de contenido que el usuario consume. Las categorias tambien ayudan, pero funcionan como una senal secundaria.

Despues se suma una senal global del catalogo:

```text
global_score = recommendation_percentage / 100
score_final = preference_score + global_score
```

El `recommendation_percentage` representa que tan recomendado es el contenido a nivel general. Se usa como apoyo para ordenar, pero no basta por si solo. El sistema exige que `preference_score > 0`, para evitar que un contenido aparezca solo porque es popular, aunque no tenga relacion con el perfil.

## Filtros y ordenamiento

Antes de responder, el servicio:

- Excluye contenido que el perfil ya vio o califico.
- Descarta candidatos sin coincidencia real con sus preferencias.
- Descarta candidatos con puntaje final menor o igual a cero.
- Respeta el limite solicitado, con maximo de `50`.
- Ordena por puntaje personalizado, porcentaje global y titulo.

Si el perfil no tiene historial ni calificaciones, devuelve una lista vacia en lugar de inventar recomendaciones.

Por ejemplo, si un perfil vio recientemente contenido de `Aventura` y categoria `Familia`, esos atributos reciben peso positivo. Luego, una pelicula nueva con esos mismos atributos tendra mas posibilidad de aparecer en **"Recomendados para ti"**. En cambio, una pelicula muy popular de `Drama` no entra automaticamente si no coincide con las preferencias del perfil.

## Implementacion

La logica principal esta en `catalog_rating_service/app/domain/recommendation_service.py`. El metodo gRPC es `GetPersonalizedRecommendations`, y el API Gateway lo expone como:

```text
GET /catalog/recommendations/for-you
```

El gateway obtiene el historial reciente del perfil, llama al servicio de recomendaciones y devuelve la seccion con el nombre requerido:

```json
{
  "sectionTitle": "Recomendados para ti",
  "items": []
}
```

En frontend, `BrowsePage.tsx` consume este endpoint y muestra la seccion cuando existen recomendaciones.

## Conclusion

El algoritmo cumple con el requisito de usar historial de reproduccion y calificaciones previas para generar una seccion personalizada. No se limita a mostrar tendencias: primero busca coincidencias con los gustos del perfil y usa la popularidad global solo como apoyo para ordenar mejor los resultados.
