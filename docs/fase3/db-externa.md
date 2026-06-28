# Migracion segura a PostgreSQL externo en Compute Engine

## Objetivo

Cumplir el requisito de persistencia aislada fuera de Kubernetes sin romper el despliegue actual de GKE. La estrategia mantiene las bases internas como rollback temporal hasta validar la VM externa.

## Estado actual encontrado

Bases internas en `k8s/02-databases.yaml`:

- `db-server`: aloja `db_auth` y `db_catalog`.
- `subscription-db`: aloja `subscription_fx_db`.
- `playback-db`: aloja `playback_db`.
- `notification-db`: aloja `notification_db`.

Consumo actual:

- `auth-service`: `DATABASE_URL` apuntaba a `db-server:5432/db_auth` antes de la migracion externa.
- `catalog-rating-service`: `DB_HOST=db-server`, `DB_NAME=db_catalog`.
- `subscription-service`: `DB_HOST=subscription-db`, `DB_NAME=subscription_fx_db`.
- `playback-service`: `DB_HOST=playback-db`, `DB_NAME=playback_db`.
- `notification-service`: `DB_HOST=notification-db`, `DB_NAME=notification_db`.
- `gateway`: `AUDIT_DB_BASE_URL` apuntaba a `db-server:5432` antes de la migracion externa.
- `inactive-accounts-cleanup`: usa `DATABASE_URL` hacia `db-server`.

## Estado objetivo

Una VM Compute Engine con PostgreSQL y multiples bases:

- `db_auth`
- `db_catalog`
- `subscription_fx_db`
- `playback_db`
- `notification_db`

La VM debe ser accesible por IP privada desde GKE. Los passwords y URLs sensibles deben vivir en Secrets reales creados fuera del repo.

## Archivos preparados

- `infra/ansible/playbooks/setup-db-server.yml`: prepara PostgreSQL externo.
- `infra/ansible/group_vars/all.example.yml`: define usuarios y bases esperadas con placeholders.
- `k8s/external-db/configmap.example.yaml`: valores no sensibles para hosts/puertos/nombres de DB.
- `k8s/external-db/secrets.example.yaml`: placeholders de credenciales. No usar valores reales en Git.
- `k8s/external-db/microservices-external-db.patch.example.yaml`: patch de ejemplo para apuntar workloads a DB externa; no esta enlazado automaticamente.
- `k8s/external-db/kustomization.yaml`: preview inactivo para validar ConfigMap/Secret externos sin tocar `k8s/kustomization.yaml`.
- `scripts/db-export-k8s.ps1`: exporta dumps desde PostgreSQL interno en Kubernetes.
- `scripts/db-restore-external.ps1`: restaura dumps en PostgreSQL externo.
- `scripts/db-validate-external-connectivity.ps1`: valida conectividad desde GKE hacia la VM DB.

## Plan de migracion recomendado

1. Confirmar IP privada de la VM `instance-20260609-081520`.
2. Configurar PostgreSQL en la VM con Ansible.
3. Validar firewall privado GKE -> VM puerto `5432`.
4. Exportar dumps desde las DB internas.
5. Restaurar dumps en la VM externa.
6. Validar conteos/tablas en la VM externa.
7. Crear `quetxal-external-db-config` y `quetxal-external-db-secrets` con valores reales fuera del repo.
8. Probar patch externo con dry-run.
9. Aplicar cambio en ventana controlada.
10. Revisar logs, smoke tests y rollback.
11. Mantener DBs internas intactas hasta completar observacion.

## Comandos seguros de preparacion

Exportar dumps:

```powershell
.\scripts\db-export-k8s.ps1 -Namespace quetxal-tv-prod -OutputDir db-dumps
```

Restaurar en VM externa. Antes de ejecutar, definir `PGPASSWORD` en la terminal local, no en el repo:

```powershell
$env:PGPASSWORD = "REPLACE_WITH_ADMIN_PASSWORD"
.\scripts\db-restore-external.ps1 -ExternalHost "PRIVATE_VM_IP" -ExternalPort 5432 -DumpDir db-dumps -AdminUser postgres
Remove-Item Env:\PGPASSWORD
```

Validar conectividad desde GKE:

```powershell
.\scripts\db-validate-external-connectivity.ps1 -ExternalHost "PRIVATE_VM_IP" -ExternalPort 5432 -Namespace quetxal-tv-prod
```

## Comandos para crear ConfigMap y Secret reales

No guardar estos valores en Git:

```powershell
kubectl create configmap quetxal-external-db-config `
  -n quetxal-tv-prod `
  --from-literal=AUTH_DB_HOST=PRIVATE_VM_IP `
  --from-literal=AUTH_DB_PORT=5432 `
  --from-literal=AUTH_DB_NAME=db_auth `
  --from-literal=CATALOG_DB_HOST=PRIVATE_VM_IP `
  --from-literal=CATALOG_DB_PORT=5432 `
  --from-literal=CATALOG_DB_NAME=db_catalog `
  --from-literal=SUBSCRIPTION_DB_HOST=PRIVATE_VM_IP `
  --from-literal=SUBSCRIPTION_DB_PORT=5432 `
  --from-literal=SUBSCRIPTION_DB_NAME=subscription_fx_db `
  --from-literal=PLAYBACK_DB_HOST=PRIVATE_VM_IP `
  --from-literal=PLAYBACK_DB_PORT=5432 `
  --from-literal=PLAYBACK_DB_NAME=playback_db `
  --from-literal=NOTIFICATION_DB_HOST=PRIVATE_VM_IP `
  --from-literal=NOTIFICATION_DB_PORT=5432 `
  --from-literal=NOTIFICATION_DB_NAME=notification_db `
  --dry-run=client -o yaml
```

```powershell
kubectl create secret generic quetxal-external-db-secrets `
  -n quetxal-tv-prod `
  --from-literal=AUTH_DATABASE_URL="postgresql://postgres:REPLACE_WITH_PASSWORD@PRIVATE_VM_IP:5432/db_auth" `
  --from-literal=AUDIT_DB_BASE_URL="postgresql://postgres:REPLACE_WITH_PASSWORD@PRIVATE_VM_IP:5432" `
  --from-literal=CATALOG_DB_USER=postgres `
  --from-literal=CATALOG_DB_PASSWORD=REPLACE_WITH_PASSWORD `
  --from-literal=SUBSCRIPTION_DB_USER=admin_sub `
  --from-literal=SUBSCRIPTION_DB_PASSWORD=REPLACE_WITH_PASSWORD `
  --from-literal=PLAYBACK_DB_USER=playback_user `
  --from-literal=PLAYBACK_DB_PASSWORD=REPLACE_WITH_PASSWORD `
  --from-literal=NOTIFICATION_DB_USER=notification_user `
  --from-literal=NOTIFICATION_DB_PASSWORD=REPLACE_WITH_PASSWORD `
  --dry-run=client -o yaml
```

Quitar `--dry-run=client -o yaml` solo con autorizacion explicita.

## Validacion de patch externo

El patch no esta conectado al despliegue real. Para validar los recursos de configuracion externa:

```powershell
kubectl apply --dry-run=client -k k8s/external-db
```

El archivo `microservices-external-db.patch.example.yaml` debe revisarse manualmente antes de convertirlo en patch activo dentro del overlay final. No se referencia desde `k8s/external-db/kustomization.yaml` porque Kustomize no permite referenciar los manifests base del directorio padre con las restricciones por defecto de `kubectl apply -k`.

No ejecutar `kubectl apply -k k8s/external-db` hasta aprobar la migracion.

## Rollback

Mientras las DB internas sigan vivas, el rollback consiste en volver a aplicar los manifests actuales de `k8s/03-microservices.yaml`, `k8s/04-frontend-gateway.yaml` y `k8s/06-inactive-accounts-cronjob.yaml` que apuntan a los Services internos.

No borrar PVCs ni Deployments de DB hasta tener validacion funcional y periodo de observacion.

## Riesgos

- Cambios escritos durante la migracion pueden divergir entre DB interna y externa si no hay ventana de mantenimiento.
- `AUDIT_DB_BASE_URL` debe apuntar al mismo host externo porque gateway lee auditoria desde `db_auth` y `db_catalog`.
- Firewall privado de GCP debe permitir GKE -> VM en `5432`.
- Los scripts de dump pueden contener datos productivos; manejar `db-dumps/` como informacion sensible.
- `k8s/external-db/*.example.yaml` contiene placeholders, no valores reales.
