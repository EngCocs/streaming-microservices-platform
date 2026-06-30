# Locust

## Objetivo

Locust permite pruebas de carga controladas para validar frontend, gateway, catalogo y planes sin ejecutar E2E completos.

## Ejecucion interactiva

```bash
locust -f load-tests/locustfile.py --host=http://IP_O_DOMINIO
```

## Ejecucion headless con reporte HTML

```bash
locust -f load-tests/locustfile.py --headless -u 50 -r 5 -t 2m --host=http://IP_O_DOMINIO --html load-tests/results/reporte.html
```

## Variables

- `HOST`: alternativa por entorno al parametro `--host`.
- `LOCUST_AUTH_TOKEN`: token opcional para rutas protegidas. No se debe commitear.

## Flujos incluidos

- Home `/`.
- Swagger/docs `/docs`.
- Catalogo `/api/catalog`.
- Detalle de contenido con ID real obtenido del catalogo.
- Planes `/api/plans?currency=GTQ`.
- Placeholder seguro para endpoint admin protegido si se provee token.

## Capturas pendientes

- Locust UI corriendo.
- Reporte HTML `load-tests/results/reporte.html`.
- Graficas de RPS, fallos y percentiles.

No ejecutar contra GCP apagado ni contra produccion sin autorizacion.
