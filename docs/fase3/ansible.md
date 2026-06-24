# Ansible

## Que es

Ansible prepara VMs externas de Compute Engine sin instalar agentes. En fase 3 se usa para configurar PostgreSQL externo, VM develop y node-exporter.

## Como funciona en este proyecto

La estructura inicial esta en `infra/ansible/`:

- `playbooks/setup-db-server.yml`: configura servidor PostgreSQL externo.
- `playbooks/setup-dev-vm.yml`: configura VM develop con Docker.
- `roles/common`: paquetes base.
- `roles/postgres`: PostgreSQL, usuarios, bases y acceso privado.
- `roles/docker`: Docker para VM develop.
- `roles/node-exporter`: metricas basicas para Prometheus.

## Archivos involucrados

- `infra/ansible/ansible.cfg`
- `infra/ansible/inventories/example.ini`
- `infra/ansible/group_vars/all.example.yml`
- `infra/ansible/playbooks/*.yml`
- `infra/ansible/roles/**`

## Comandos de validacion

```bash
cd infra/ansible
ansible-playbook --syntax-check playbooks/setup-db-server.yml
ansible-playbook --syntax-check playbooks/setup-dev-vm.yml
```

Ejecutar solo si Ansible esta instalado.

## Comandos que NO deben ejecutarse sin autorizacion

```bash
ansible-playbook playbooks/setup-db-server.yml
ansible-playbook playbooks/setup-dev-vm.yml
```

## Capturas pendientes

- Playbook aplicado en VM DB.
- PostgreSQL escuchando en IP privada.
- Bases creadas.
- node-exporter activo.

## Riesgos

- Las variables example contienen placeholders; nunca deben reemplazarse por secretos reales versionados.
- El rol usa `community.general` para algunas tareas; puede requerir instalar coleccion en el equipo/runner.
- La conectividad SSH depende de firewall, IAP, VPN o bastion.
