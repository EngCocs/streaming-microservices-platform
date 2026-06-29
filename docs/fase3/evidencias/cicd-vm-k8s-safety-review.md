# CI/CD VM APP and GKE safety review

Fecha: 2026-06-29

## develop -> VM APP

Workflow revisado: `.github/workflows/cd-develop.yml`

- Se ejecuta en `push` a `develop`.
- Ejecuta el workflow reusable de CI antes de construir o desplegar.
- Construye imagenes con tag inmutable `develop-<sha>`.
- Publica en GHCR.
- Despliega en VM APP con Ansible.
- Genera inventario temporal sin secretos versionados.
- Ejecuta smoke tests contra `APP_VM_PUBLIC_URL`.
- No despliega a GKE en `develop`.
- No usa tag `latest`.
- No ejecuta Terraform automaticamente.

## tag v* -> GKE

Workflow revisado: `.github/workflows/release.yml`

- Se ejecuta en tags `v*` y manualmente con version controlada.
- Ejecuta CI antes de build/deploy.
- Construye imagenes con el tag de release.
- Autentica en GCP, obtiene credenciales GKE y aplica manifiestos.
- Mantiene Ingress como entrada.
- Crea/actualiza ConfigMap y Secret de DB externa desde GitHub Secrets.
- Ejecuta `rollout status`, valida que no haya `latest` y corre smoke tests.
- No despliega VM APP en tags.
- No crea bases de datos en Kubernetes.

## Riesgos residuales

- El deploy real depende de que existan GitHub Secrets completos y correctos.
- El workflow de release aplica `k8s/05-ingress.yaml` y `kubectl apply -k k8s`; se debe mantener el kustomization sin recursos DB activos.
- El workflow de develop asume que Ansible puede alcanzar la VM APP por SSH desde GitHub Actions.
