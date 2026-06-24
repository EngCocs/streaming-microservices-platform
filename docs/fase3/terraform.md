# Terraform

## Que es

Terraform modela infraestructura GCP de forma declarativa para que el despliegue de fase 3 sea reproducible.

## Como funciona en este proyecto

La estructura inicial esta en `infra/terraform/` y separa responsabilidades por modulo:

- `modules/network`: VPC, subnet y firewall.
- `modules/gke`: cluster GKE y node pool.
- `modules/compute-db`: VM externa para PostgreSQL.
- `modules/storage`: buckets GCS de media y backups.
- `modules/service-accounts`: cuentas de servicio para GKE, GCS, DB y CI/CD.

## Archivos involucrados

- `infra/terraform/versions.tf`
- `infra/terraform/providers.tf`
- `infra/terraform/variables.tf`
- `infra/terraform/main.tf`
- `infra/terraform/outputs.tf`
- `infra/terraform/terraform.tfvars.example`
- `infra/terraform/modules/**`

## Comandos de validacion

```bash
cd infra/terraform
terraform fmt -recursive
terraform init -backend=false
terraform validate
```

Ejecutar solo si Terraform esta instalado.

## Comandos que NO deben ejecutarse sin autorizacion

```bash
terraform apply
terraform destroy
terraform import
```

## Capturas pendientes

- Plan de Terraform.
- Recursos creados en GCP.
- VPC/subnet/firewall.
- Cluster GKE.
- VM externa DB.
- Buckets GCS.

## Riesgos

- Los nombres de buckets deben ser globalmente unicos.
- La VM de DB se crea sin IP publica por defecto; Ansible puede requerir bastion, VPN o IAP.
- Falta definir backend remoto para el state.
- Falta validar cuotas y permisos reales del proyecto GCP.
