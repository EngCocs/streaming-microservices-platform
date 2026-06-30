# Auth flow

El flujo autenticado queda como placeholder seguro.

1. Proveer `LOCUST_AUTH_TOKEN` desde entorno local si se quiere probar una ruta protegida.
2. No commitear usuarios, passwords ni tokens.
3. Probar `/api/admin/reports/audit?format=json&limit=10&offset=0`.

Riesgo: sin token la ruta debe responder 401; eso no es fallo de infraestructura.
