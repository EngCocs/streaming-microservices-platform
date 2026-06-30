# Catalog flow

1. Solicitar `/api/catalog`.
2. Validar HTTP 200.
3. Extraer un `contentId`, `content_id` o `id` real.
4. Solicitar `/api/catalog/{id}`.
5. Validar HTTP 200.

Riesgo: si el catalogo esta vacio, la prueba debe fallar porque el release no cumple el flujo minimo.
