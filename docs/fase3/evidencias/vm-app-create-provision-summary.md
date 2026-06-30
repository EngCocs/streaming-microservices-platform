# VM APP create and provision summary

Fecha: 2026-06-29

## Terraform

Root usado: `infra/terraform-vm-app`

No se uso el root inseguro `infra/terraform`.

Primer plan seguro con SSH restringido:

- `7 to add, 0 to change, 0 to destroy`
- Incluia service account, IAM minimo, bucket IAM, firewall HTTP/HTTPS, firewall SSH y VM APP.

Resultado:

- Service account creada: `quetxal-tv-app@project-4b24b3bf-1e2c-41b8-b73.iam.gserviceaccount.com`
- IAM logging/metrics creado para la VM APP.
- Permiso `roles/storage.objectUser` creado sobre el bucket media.
- Firewall HTTP/HTTPS creado.
- Firewall SSH creado solo para `190.14.140.43/32`.
- VM APP creada.

## Capacidad de zona

La zona solicitada `us-central1-f` no tuvo capacidad para:

- `e2-medium`
- `e2-standard-2`
- `n1-standard-2`
- `n2-standard-2`
- `n2d-standard-2`

Para completar la VM sin tocar recursos existentes, se creo la VM APP en `us-central1-a`, dentro de la misma region `us-central1`, red `default` y subred `default`.

## VM APP

- Nombre: `quetxal-tv-app-vm`
- Zona: `us-central1-a`
- Machine type: `e2-standard-2`
- IP externa: `104.197.197.169`
- IP interna: `10.128.0.13`
- URL publica HTTP esperada despues del deploy Compose: `http://104.197.197.169`

## Provisionamiento Ansible

Ejecutado desde WSL con Ansible `core 2.20.1`.

Resultado:

- Docker instalado.
- Docker Compose plugin instalado.
- `node_exporter` activo en puerto `9100`.
- Directorio `/opt/quetxal-tv` creado.
- PostgreSQL no fue instalado en VM APP.

## Deploy Compose

No ejecutado por falta de secretos locales:

- `GHCR_USERNAME`
- `GHCR_TOKEN`
- `DB_USER`
- `DB_PASSWORD`
- `DB_SUBSCRIPTION_PASSWORD`
- `DB_PLAYBACK_PASSWORD`
- `DB_NOTIFICATION_PASSWORD`
- `JWT_SECRET`

Se evita levantar el stack con placeholders para no generar configuracion falsa ni filtrar secretos.

## Validaciones

- `docker ps` en VM APP no muestra contenedores.
- No hay contenedores PostgreSQL/MySQL/MongoDB en VM APP.
- VM APP conecta a `10.128.0.3:5432`.
- HTTP puerto 80 no responde aun porque el reverse proxy no fue desplegado.
