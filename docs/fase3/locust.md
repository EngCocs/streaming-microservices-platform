# Locust

## Que es

Locust ejecuta pruebas de carga HTTP con usuarios concurrentes.

## Como funciona en este proyecto

`load-tests/locustfile.py` prueba home, docs, catalogo, detalle dinamico y planes. No incluye credenciales reales.

## Archivos involucrados

- `load-tests/locustfile.py`
- `load-tests/README.md`
- `load-tests/scenarios/*.md`
- `load-tests/results/.gitkeep`

## Comandos de validacion

```bash
python -m py_compile load-tests/locustfile.py
```

## Comandos para cuando GCP este encendido

```bash
locust -f load-tests/locustfile.py --host=http://IP_O_DOMINIO
locust -f load-tests/locustfile.py --headless -u 50 -r 5 -t 2m --host=http://IP_O_DOMINIO --html load-tests/results/reporte.html
```

## Comandos que NO deben ejecutarse sin autorizacion

```bash
locust -f load-tests/locustfile.py --headless -u 500 -r 50 -t 10m --host=http://IP_PUBLICA
```

## Capturas pendientes

- Configuracion de usuarios en Locust UI.
- Grafica de requests por segundo.
- Grafica de fallos.
- Percentiles.
- Reporte HTML.

## Riesgos

- Si el catalogo esta vacio, el flujo de detalle falla correctamente.
- Endpoints protegidos requieren token externo por variable `LOCUST_AUTH_TOKEN`.
