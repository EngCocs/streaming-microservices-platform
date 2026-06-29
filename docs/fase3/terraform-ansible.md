# Terraform y Ansible para VM APP

## Terraform

Ruta: `infra/terraform`

Agrega:

- Modulo `modules/compute-app`.
- VM propuesta `quetxal-tv-app-vm`.
- Firewall HTTP/HTTPS para tags `quetxal-app-vm`.
- Service account `quetxal-tv-app`.
- Output de IP externa e interna de VM APP.

Comandos seguros:

```bash
cd infra/terraform
terraform fmt -recursive
terraform init
terraform validate
terraform plan -out=tfplan
```

No ejecutar `terraform apply` sin aprobacion.

## Ansible

Ruta: `infra/ansible`

Playbooks:

- `playbooks/provision-app-vm.yml`: instala Docker, Docker Compose plugin, node_exporter y prepara `/opt/quetxal-tv`.
- `playbooks/deploy-app-vm.yml`: copia compose/config, genera `.env` desde variables externas, hace login GHCR y levanta el stack.
- `playbooks/provision-db-vm.yml`: prepara exporters/logging sin desplegar la app ni tocar PostgreSQL.

Validacion:

```bash
cd infra/ansible
ansible-playbook --syntax-check playbooks/provision-app-vm.yml
ansible-playbook --syntax-check playbooks/deploy-app-vm.yml
```
