# Kubernetes External Database Preparation

This folder documents the phase 3 target state: PostgreSQL must run outside Kubernetes on Compute Engine VMs.

Current files such as `k8s/01-pvc.yaml`, `k8s/02-databases.yaml` and the database-related parts of `k8s/02b-db-setup-job.yaml` are legacy/internal-db manifests. Keep them until the external DB migration is approved and validated.

## Target Model

- GKE runs only frontend, gateway, microservices, Redis if accepted, and jobs.
- PostgreSQL runs on external Compute Engine VM(s).
- Microservices connect to private VM IP/DNS over the VPC.
- Secrets hold database passwords and sensitive connection strings.
- ConfigMaps hold non-sensitive DB host, port and database names.

## Files

- `configmap.example.yaml`: non-sensitive external DB connection values.
- `secrets.example.yaml`: placeholders for sensitive values. Do not commit real secrets.

## Migration Notes

1. Provision DB VM with Terraform.
2. Configure PostgreSQL with Ansible.
3. Load schemas/migrations into external DB.
4. Create Kubernetes ConfigMap/Secrets from reviewed values.
5. Update Deployments to read external DB values.
6. Remove DB Deployments/PVCs from the release overlay only after validation.

## RollingUpdate Recommendation

For small GKE clusters, current `maxSurge: 1` can temporarily require extra CPU during rollout. Consider changing application Deployments to:

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 0
    maxUnavailable: 1
```

This avoids extra Pods during rollout but allows one unavailable replica at a time. Do not apply until the team accepts the tradeoff.

## Safe Validation

```bash
kubectl apply --dry-run=client -k k8s
kubectl diff -k k8s
```

Do not run `kubectl apply -k k8s` until approved.
