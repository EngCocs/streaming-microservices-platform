# Terraform VM APP safety analysis

Fecha: 2026-06-29

## Resultado del plan del root actual

El root `infra/terraform` no debe aplicarse para crear la VM APP porque el estado local no esta conectado/importado a la infraestructura existente. El plan guardado en `docs/fase3/evidencias/terraform-plan-before-vm-app-safety-review.txt` reporta:

```text
Plan: 24 to add, 0 to change, 0 to destroy.
```

## Clasificacion de recursos del plan peligroso

| Recurso | Clasificacion | Motivo |
| --- | --- | --- |
| `module.compute_app.google_compute_instance.this` | Seguro para crear, pero debe aislarse | Es la VM APP nueva deseada, pero no debe aplicarse junto con recursos existentes no importados. |
| `module.compute_db.google_compute_instance.this` | Duplicado peligroso | La VM BD `instance-20260609-081520` ya existe y contiene PostgreSQL real. No debe recrearse. |
| `module.gke.google_container_cluster.this` | Duplicado peligroso | El cluster GKE `quetxal-tv-release` ya existe. No debe recrearse. |
| `module.gke.google_container_node_pool.primary` | Duplicado peligroso | Node pool asociado al cluster existente. No debe recrearse desde este plan. |
| `module.network.google_compute_firewall.allow_app_http` | Excluir del apply del root actual | Regla util para VM APP, pero debe crearse desde un root minimo contra la red existente. |
| `module.network.google_compute_firewall.allow_internal` | Recurso existente o ajeno al objetivo | Regla de red general. No es necesaria para crear solo VM APP. |
| `module.network.google_compute_firewall.allow_postgres_private` | Recurso existente o ajeno al objetivo | No debe abrir ni modificar PostgreSQL desde el plan de VM APP. |
| `module.network.google_compute_network.this` | Duplicado peligroso | GKE y VM BD usan la red existente `default`; no debe crearse VPC nueva. |
| `module.network.google_compute_subnetwork.this` | Duplicado peligroso | GKE y VM BD usan la subred existente `default` en `us-central1`; no debe crearse subred nueva. |
| `module.service_accounts.google_project_iam_member.app_logging` | Seguro si se limita al SA de VM APP | Debe quedarse solo en el root aislado. |
| `module.service_accounts.google_project_iam_member.app_metrics` | Seguro si se limita al SA de VM APP | Debe quedarse solo en el root aislado. |
| `module.service_accounts.google_project_iam_member.cicd_container_developer` | Excluir del apply de VM APP | Permiso CI/CD ajeno a la creacion de la VM APP. |
| `module.service_accounts.google_project_iam_member.gke_nodes_logging` | Excluir del apply de VM APP | Permiso de nodos GKE ajeno a la VM APP. |
| `module.service_accounts.google_project_iam_member.gke_nodes_metrics` | Excluir del apply de VM APP | Permiso de nodos GKE ajeno a la VM APP. |
| `module.service_accounts.google_service_account.app` | Seguro para crear o importar | Puede existir como SA de VM APP. Si ya existe, debe importarse antes del apply. |
| `module.service_accounts.google_service_account.cicd` | Excluir del apply de VM APP | Service account CI/CD ajeno al objetivo. |
| `module.service_accounts.google_service_account.db` | Duplicado peligroso | La VM BD existente no debe gestionarse desde el plan de VM APP. |
| `module.service_accounts.google_service_account.gcs` | Excluir del apply de VM APP | SA de GCS ajeno a la creacion de la VM APP. |
| `module.service_accounts.google_service_account.gke_nodes` | Excluir del apply de VM APP | SA de nodos GKE ajeno al objetivo. |
| `module.storage.google_storage_bucket.backups` | Duplicado peligroso | Bucket existente. Debe leerse como data source. |
| `module.storage.google_storage_bucket.media` | Duplicado peligroso | Bucket existente. Debe leerse como data source. |
| `module.storage.google_storage_bucket_iam_member.app_media_writer` | Seguro si se limita al SA de VM APP | Debe quedarse solo en el root aislado y apuntar al bucket existente. |
| `module.storage.google_storage_bucket_iam_member.backup_writer` | Excluir del apply de VM APP | Permiso de backup ajeno a la VM APP. |
| `module.storage.google_storage_bucket_iam_member.media_writer` | Excluir del apply de VM APP | Permiso de otro SA ajeno a la VM APP. |

## Decision

Se crea el root aislado `infra/terraform-vm-app` para crear solo recursos relacionados con `quetxal-tv-app-vm`.

El root incluye data sources opcionales (`validate_existing_resources = true`) para validar red, subred, buckets y VM BD cuando las credenciales de Terraform tengan permisos de lectura. En la sesion local actual, Terraform usa una cuenta sin `compute.networks.get`, `compute.subnetworks.get`, `compute.instances.get` ni `storage.buckets.get`, por lo que el plan seguro por defecto no fuerza esas lecturas y referencia los recursos existentes por nombre.

## Infraestructura existente detectada

| Elemento | Valor |
| --- | --- |
| Red GKE/BD | `default` |
| Subred GKE/BD | `default` en `us-central1` |
| VM BD | `instance-20260609-081520` |
| IP privada VM BD | `10.128.0.3` |

## Riesgo SSH

El root aislado no crea regla SSH si `allowed_ssh_cidr` esta vacio. Para habilitar SSH de forma controlada, ejecutar el plan/apply con `-var="allowed_ssh_cidr=<IP_PUBLICA_EQUIPO>/32"`.

## Resultado del plan del root aislado

El plan guardado en `docs/fase3/evidencias/terraform-vm-app-only-plan.txt` reporta:

```text
Plan: 6 to add, 0 to change, 0 to destroy.
```

Recursos que crearia:

- `google_compute_firewall.app_http_https`
- `google_compute_instance.app_vm`
- `google_project_iam_member.app_logging`
- `google_project_iam_member.app_metrics`
- `google_service_account.app`
- `google_storage_bucket_iam_member.app_media_object_user`

Confirmacion de alcance:

- No crea GKE.
- No crea VPC.
- No crea subred.
- No crea VM BD.
- No crea buckets.
- No crea recursos Kubernetes.
- No crea bases de datos.
