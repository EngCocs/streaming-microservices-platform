# Smoke tests

## Que es

Los smoke tests validan rapidamente que el despliegue responde en rutas criticas.

## Como funciona en este proyecto

Existen scripts para Linux/macOS y PowerShell:

- `scripts/smoke-tests.sh`
- `scripts/smoke-tests.ps1`

Validan:

- `/`
- `/docs`
- `/api/catalog`
- `/api/catalog/{id}` con ID real obtenido del catalogo
- `/api/plans?currency=GTQ` si existe

## Comandos de validacion

Validacion local o contra proxy local:

```bash
BASE_URL=http://localhost:5173 bash scripts/smoke-tests.sh
```

```powershell
.\scripts\smoke-tests.ps1 -BaseUrl "http://localhost:5173"
```

Cuando GCP este encendido y autorizado:

```bash
BASE_URL=http://IP_O_DOMINIO bash scripts/smoke-tests.sh
```

```powershell
.\scripts\smoke-tests.ps1 -BaseUrl "http://IP_O_DOMINIO"
```

## Comandos que NO deben ejecutarse sin autorizacion

No ejecutar contra IP publica si GCP esta apagado o si no se autorizo trafico de prueba.

## Capturas pendientes

- Ejecucion exitosa en terminal.
- Codigo de salida 0.
- Evidencia de detalle de catalogo con ID real.

## Riesgos

- `/api/plans?currency=GTQ` se trata como opcional solo si devuelve 404.
- Cualquier otro error en planes falla el smoke test.
