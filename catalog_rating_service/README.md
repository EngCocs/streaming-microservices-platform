# catalog-rating-service

Microservicio Python gRPC para el modulo de catalogo, busqueda, detalle y calificaciones de Quetxal TV.

Este servicio:

- Lista contenido publicado del catalogo.
- Busca y filtra contenido publicado por titulo, categoria, genero y tipo.
- Devuelve detalle, reparto, temporadas y episodios.
- Registra o actualiza una calificacion por `content_id + profile_id`.
- Consulta el porcentaje global de recomendacion usando `fn_porcentaje_recomendacion`.

Este servicio no reproduce video, no almacena historial de reproduccion y no valida perfiles contra una tabla local. `profile_id` es una referencia externa enviada por el API Gateway.

## Estructura

```text
app/
  main.py
  grpc_server.py
  config.py
  generated/
  domain/
  repositories/
  utils/
db/
  catalog_rating_db_postgresql.sql
  catalog_rating_db.dbml
Docs/
proto/
  catalog_rating.proto
scripts/
  test_database.py
  test_grpc_client.py
requirements.txt
Dockerfile
.env.example
.env.local.example
docker-compose.catalog-rating.yml
```

## Dependencias

Se usa `psycopg2-binary` para conectarse a PostgreSQL. Es una opcion practica para desarrollo y contenedores porque evita compilar dependencias nativas en la instalacion inicial.

```powershell
cd catalog_rating_service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Generar stubs gRPC

El proto operativo esta en `proto/catalog_rating.proto`. El archivo original en `Docs/catalog_rating.proto` se conserva como documentacion.

```powershell
cd catalog_rating_service
python -m grpc_tools.protoc -I proto --python_out=app/generated --grpc_python_out=app/generated proto/catalog_rating.proto
```

Esto genera:

- `app/generated/catalog_rating_pb2.py`
- `app/generated/catalog_rating_pb2_grpc.py`

## Variables de entorno

Copiar `.env.example` a `.env` y ajustar valores si aplica.

```env
GRPC_HOST=0.0.0.0
GRPC_PORT=50053
DB_HOST=localhost
DB_PORT=5432
DB_NAME=catalog_rating_db
DB_USER=postgres
DB_PASSWORD=postgres
```

## Inicializar base de datos

Crear la base `catalog_rating_db` en PostgreSQL y ejecutar el script:

```powershell
cd catalog_rating_service
psql -h localhost -U postgres -d catalog_rating_db -f db/catalog_rating_db_postgresql.sql
```

El script crea tablas, indices, vistas, triggers, `sp_registrar_o_actualizar_calificacion` y `fn_porcentaje_recomendacion`.
En desarrollo puede re-ejecutarse sobre la misma base: antes de recrear triggers ejecuta `DROP TRIGGER IF EXISTS`.

## Base de datos local aislada

Este microservicio incluye un compose propio para levantar solo PostgreSQL del catalog-rating-service. No depende del `docker-compose.local.yml` de la raiz.

Levantar la base local:

```powershell
cd catalog_rating_service
docker compose -f docker-compose.catalog-rating.yml up -d
```

Copiar variables locales si se quiere ejecutar el servicio o scripts contra el puerto `5434`:

```powershell
cd catalog_rating_service
Copy-Item .env.local.example .env.local
```

Ejecutar el script principal de base de datos usando el cliente `psql` del contenedor:

```powershell
cd catalog_rating_service
Get-Content .\db\catalog_rating_db_postgresql.sql | docker exec -i catalog-rating-postgres psql -U postgres -d catalog_rating_db
```

Ejecutar datos semilla:

```powershell
cd catalog_rating_service
Get-Content .\db\seed.sql | docker exec -i catalog-rating-postgres psql -U postgres -d catalog_rating_db
```

Alternativa si tienes `psql` instalado localmente:

```powershell
cd catalog_rating_service
psql -h localhost -p 5434 -U postgres -d catalog_rating_db -f db/catalog_rating_db_postgresql.sql
psql -h localhost -p 5434 -U postgres -d catalog_rating_db -f db/seed.sql
```

Ejecutar prueba de humo de base de datos:

```powershell
cd catalog_rating_service
python scripts/test_database.py
```

## Prueba de humo gRPC

Flujo completo recomendado para validar los RPC reales contra PostgreSQL local:

```powershell
cd catalog_rating_service
docker compose -f docker-compose.catalog-rating.yml up -d
Get-Content .\db\catalog_rating_db_postgresql.sql | docker exec -i catalog-rating-postgres psql -U postgres -d catalog_rating_db
Get-Content .\db\seed.sql | docker exec -i catalog-rating-postgres psql -U postgres -d catalog_rating_db
python -m grpc_tools.protoc -I proto --python_out=app/generated --grpc_python_out=app/generated proto/catalog_rating.proto
```

Iniciar el servidor en una terminal:

```powershell
cd catalog_rating_service
$env:GRPC_HOST='0.0.0.0'
$env:GRPC_PORT='50053'
$env:DB_HOST='localhost'
$env:DB_PORT='5434'
$env:DB_NAME='catalog_rating_db'
$env:DB_USER='postgres'
$env:DB_PASSWORD='postgres'
python -m app.main
```

Ejecutar el cliente de prueba en otra terminal:

```powershell
cd catalog_rating_service
$env:GRPC_HOST='localhost'
$env:GRPC_PORT='50053'
python scripts/test_grpc_client.py
```

El cliente prueba:

- `ListCatalog`
- `SearchContent` por titulo
- `SearchContent` por categoria y genero
- `GetContentDetail`
- `GetRecommendation`
- `RateContent` con estrellas y actualizacion
- `RateContent` con pulgar arriba explicito
- Casos negativos para estrellas invalidas, pulgar sin `recommended` y detalle inexistente

Debe terminar con:

```text
gRPC smoke test completed successfully.
```

Detener la base local:

```powershell
cd catalog_rating_service
docker compose -f docker-compose.catalog-rating.yml down
```

Eliminar tambien el volumen local del microservicio:

```powershell
cd catalog_rating_service
docker compose -f docker-compose.catalog-rating.yml down -v
```

Para repetir pruebas desde una base completamente limpia, usa `down -v` antes de levantar nuevamente el contenedor. `db/seed.sql` esta preparado con UUIDs fijos y `ON CONFLICT`, pero reiniciar el volumen evita arrastrar datos creados por pruebas manuales.

## Ejecutar localmente

```powershell
cd catalog_rating_service
python -m grpc_tools.protoc -I proto --python_out=app/generated --grpc_python_out=app/generated proto/catalog_rating.proto
python -m app.main
```

Por defecto el servidor escucha en `0.0.0.0:50053`.

## Docker

```powershell
cd catalog_rating_service
docker build -t catalog-rating-service .
docker run --env-file .env -p 50053:50053 catalog-rating-service
```

El Dockerfile genera los stubs durante el build y no depende de archivos fuera de `catalog_rating_service/`.

## RPC disponibles

- `ListCatalog`: devuelve contenido `PUBLISHED` paginado.
- `SearchContent`: busca y filtra solo contenido `PUBLISHED`.
- `GetContentDetail`: devuelve detalle solo si el contenido esta `PUBLISHED`.
- `RateContent`: registra o actualiza una calificacion por `content_id + profile_id`.
- `GetRecommendation`: consulta porcentaje global, total de calificaciones y positivas.

## Reglas de negocio implementadas

- `ListCatalog`, `SearchContent` y `GetContentDetail` usan vistas que filtran contenido `PUBLISHED`.
- `RateContent` exige `content_id`, `profile_id`, `rating_type` valido y valores validos.
- Para estrellas, `stars` debe estar entre 1 y 5.
- Para pulgar arriba/abajo, `recommended` representa `true` o `false`.
- El porcentaje global se obtiene desde `fn_porcentaje_recomendacion`.

## Pendientes de integracion con API Gateway

- Definir como el Gateway enviara `profile_id` del perfil activo.
- Alinear codigos de error gRPC con las respuestas HTTP del Gateway.
- Agregar health checks si el compose local o cloud los requiere.
- Confirmar nombre de host de PostgreSQL en `docker-compose.local.yml` sin modificarlo desde este modulo.
- Agregar pruebas de contrato con mensajes generados desde `proto/catalog_rating.proto`.
