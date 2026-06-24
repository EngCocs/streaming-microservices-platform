# Ansible - Quetxal TV Persona 3

This directory prepares external Compute Engine VMs for phase 3.

It is not intended to be run against production until inventory, variables and SSH access are reviewed.

## Playbooks

- `playbooks/setup-db-server.yml`: prepares an external PostgreSQL VM.
- `playbooks/setup-dev-vm.yml`: prepares a development VM with Docker.

## Safe Validation

```bash
ansible-playbook --syntax-check playbooks/setup-db-server.yml
ansible-playbook --syntax-check playbooks/setup-dev-vm.yml
```

Run only if Ansible is installed.

## Do Not Run Without Approval

```bash
ansible-playbook playbooks/setup-db-server.yml
ansible-playbook playbooks/setup-dev-vm.yml
```

## Secrets

Use `group_vars/all.example.yml` as a template. Do not commit real database passwords, SMTP credentials, JWT secrets or SSH keys.
