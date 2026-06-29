# Terraform - Quetxal TV Persona 3

This directory defines the initial GCP infrastructure model for phase 3.

It is intentionally a scaffold until the team approves real cloud changes. Do not run `terraform apply` or `terraform destroy` without explicit authorization.

## What It Models

- VPC and subnet with secondary ranges for GKE.
- Minimal firewall rules for SSH, internal traffic and PostgreSQL private access.
- GKE cluster and node pool.
- External Compute Engine VM intended for PostgreSQL.
- External Compute Engine VM intended for Docker Compose application deployment.
- GCS media and backup buckets.
- Service accounts for GKE nodes, GCS access, CI/CD, DB VM and APP VM operations.

## Safe Validation

```bash
terraform fmt -recursive
terraform init -backend=false
terraform validate
```

Run only if Terraform is installed.

## Forbidden Without Approval

```bash
terraform apply
terraform destroy
gcloud delete
gcloud compute instances delete
gcloud container clusters delete
```

## Secrets

No passwords, tokens or private keys belong in Terraform variables committed to the repo. Use Secret Manager, Kubernetes Secrets or Ansible Vault later.
