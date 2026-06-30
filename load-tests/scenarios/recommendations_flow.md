# Recommendations flow

1. Obtener contenido real desde `/api/catalog`.
2. Leer `recommendationPercentage` si existe.
3. Abrir detalle de contenido.
4. Confirmar que el endpoint no devuelve 5xx.

Las acciones de rating requieren autenticacion y no deben usar credenciales hardcodeadas.
