# Ansible VM APP safety review

Fecha: 2026-06-29

## Inventario

Se agrego `infra/ansible/inventories/gcp.ini.example` con placeholders para consumir los outputs de Terraform:

- `app_vm_external_ip`
- `app_vm_internal_ip`

No contiene llaves privadas, usuarios reales obligatorios ni secretos.

## Playbooks revisados

| Playbook | Resultado |
| --- | --- |
| `infra/ansible/playbooks/provision-app-vm.yml` | Prepara la VM APP con Docker, Docker Compose, directorio `/opt/quetxal-tv`, exporters/logging y no instala PostgreSQL. |
| `infra/ansible/playbooks/deploy-app-vm.yml` | Copia `docker-compose.cloud.yml`, copia Nginx, renderiza `.env` desde variables seguras, hace login GHCR con `no_log`, ejecuta `docker compose pull` y `docker compose up -d`. |
| `infra/ansible/playbooks/provision-db-vm.yml` | Solo mantiene observabilidad de la VM BD. No despliega el proyecto completo y no destruye el contenedor PostgreSQL. |

## Ajustes de seguridad

- El grupo de inventario se alinea a `[app_vm]` para VM APP y `[db_vm]` para VM BD.
- El `.env` real se genera en la VM con `mode: "0600"` y `no_log: true`.
- No hay instalacion de PostgreSQL en VM APP.
- No hay secretos reales versionados.

## Pendiente antes de ejecucion real

Validar conectividad SSH contra `app_vm_external_ip` despues de crear la VM APP y usar un CIDR SSH restringido si se decide crear la regla desde Terraform.

## Validacion local

No se pudo ejecutar `ansible-playbook --syntax-check` en esta maquina porque el binario `ansible-playbook` no esta instalado en el entorno local. Los comandos intentados quedaron registrados en:

- `docs/fase3/evidencias/ansible-provision-app-vm-safety-syntax.txt`
- `docs/fase3/evidencias/ansible-deploy-app-vm-safety-syntax.txt`
- `docs/fase3/evidencias/ansible-provision-db-vm-safety-syntax.txt`
