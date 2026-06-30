# Manual de automatización con Ansible

Proyecto: **Quetxal TV - Software Avanzado - Fase 3**

---

## 1. Objetivo del manual

Documentar el uso de **Ansible** para aprovisionar y desplegar componentes en servidores externos, especialmente:

- VM APP.
- VM BD externa.
- Instalación de Docker y Docker Compose.
- Configuración de exporters y agentes.
- Despliegue de la aplicación con Docker Compose.

---

## 2. Qué es Ansible

**Ansible** es una herramienta de automatización de configuración, despliegue y orquestación. Permite ejecutar tareas en servidores remotos usando conexiones SSH.

A diferencia de otras herramientas, Ansible es **agentless**, es decir, no requiere instalar un agente permanente en los servidores administrados. El nodo controlador se conecta por SSH y ejecuta módulos o comandos de forma controlada.

---

## 3. Cómo funciona Ansible

Ansible usa principalmente:

### 3.1 Inventarios

Definen los hosts administrados.

Ejemplo:

```text
infra/ansible/inventories/gcp.ini.example
```

Grupos esperados:

```text
[app_vm]
quetxal-app ansible_host=104.197.197.169

[db_vm]
quetxal-db ansible_host=10.128.0.3
```

El inventario real no debe subirse si contiene usuario, IPs privadas sensibles o rutas locales de llaves.

### 3.2 Playbooks

Archivos YAML que definen tareas a ejecutar.

Playbooks relevantes:

```text
infra/ansible/playbooks/provision-app-vm.yml
infra/ansible/playbooks/deploy-app-vm.yml
infra/ansible/playbooks/provision-db-vm.yml
```

### 3.3 Roles

Agrupan tareas reutilizables.

Roles relevantes:

```text
infra/ansible/roles/docker/
infra/ansible/roles/logging-agent/
infra/ansible/roles/monitoring-exporters/
```

---

## 4. Uso de Ansible en el proyecto

### 4.1 Provisionamiento de VM APP

El playbook `provision-app-vm.yml` instala y prepara herramientas base:

- Docker.
- Docker Compose.
- Directorio `/opt/quetxal-tv`.
- node_exporter.
- Permisos de sistema.

### 4.2 Despliegue de VM APP

El playbook `deploy-app-vm.yml` realiza:

- Copia de `docker-compose.cloud.yml`.
- Copia de configuración de reverse proxy.
- Creación de `/opt/quetxal-tv/.env` desde variables seguras.
- Login a GHCR.
- `docker compose pull`.
- `docker compose up -d --remove-orphans`.
- Recreación del reverse proxy para evitar caché de DNS interno de Nginx.
- Validación de `.env` sin imprimir valores.

### 4.3 Provisionamiento de VM BD

El playbook `provision-db-vm.yml` documenta la preparación de la VM BD externa, donde se ejecuta PostgreSQL fuera del clúster Kubernetes.

---

## 5. Configuración paso a paso

### 5.1 Verificar conexión SSH a VM APP

```cmd
ssh -i "%USERPROFILE%\.ssh\quetxal_vm_actions" pgschaart_gmail_com@104.197.197.169 "hostname && docker --version && docker compose version"
```


![alt text](image.png)


---

### 5.2 Validar sintaxis de playbooks

Desde WSL o entorno donde esté instalado Ansible:

```bash
cd /mnt/c/Users/pscha/Desktop/SA/SA_PROYECTO_G2
ansible-playbook --syntax-check infra/ansible/playbooks/provision-app-vm.yml
ansible-playbook --syntax-check infra/ansible/playbooks/deploy-app-vm.yml
ansible-playbook --syntax-check infra/ansible/playbooks/provision-db-vm.yml
```

![alt text](image-1.png)



---

### 5.3 Ejecutar provisionamiento de VM APP

Ejemplo conceptual:

```bash
ansible-playbook -i infra/ansible/inventories/gcp.ini infra/ansible/playbooks/provision-app-vm.yml
```

El resultado debe mostrar tareas `ok` o `changed`, sin fallos.

![alt text](image-2.png)


---

### 5.4 Ejecutar despliegue de VM APP

Normalmente lo ejecuta GitHub Actions mediante `.github/workflows/cd-develop.yml`. El flujo automatizado hace:

1. Build de imágenes.
   
2. Push a GHCR.
3. Conexión SSH a VM APP.
4. Ejecución de Ansible.
5. Levantamiento con Docker Compose.
6. Smoke tests.

Comando local conceptual:

```bash
ansible-playbook -i infra/ansible/inventories/gcp.ini infra/ansible/playbooks/deploy-app-vm.yml
```

En CI/CD las variables sensibles se pasan desde GitHub Secrets y no se imprimen.

![alt text](image-3.png).



---

## 6. Verificación posterior al despliegue

### 6.1 Ver contenedores en VM APP

```cmd
ssh -i "%USERPROFILE%\.ssh\quetxal_vm_actions" pgschaart_gmail_com@104.197.197.169 "cd /opt/quetxal-tv && docker compose --env-file .env -f docker-compose.cloud.yml ps"
```

![alt text](image-4.png)



---

### 6.2 Verificar que no hay bases de datos en VM APP

```cmd
ssh -i "%USERPROFILE%\.ssh\quetxal_vm_actions" pgschaart_gmail_com@104.197.197.169 "docker ps --format '{{.Names}}' | grep -Ei 'postgres|mysql|mongo|db-auth|db-catalog|subscription-db|playback-db|notification-db' || true"
```

Resultado esperado: no debe devolver contenedores de base de datos.
![alt text](image-5.png)

---

### 6.3 Verificar HTTP público

```cmd
curl.exe -I http://104.197.197.169
curl.exe http://104.197.197.169/docs
curl.exe "http://104.197.197.169/api/catalog?page=1&pageSize=5"
```
![alt text](image-6.png)



---

## 7. Seguridad en Ansible

Las tareas que escriben secretos usan:

```yaml
no_log: true
```

Esto evita imprimir valores como:

- `DB_PASSWORD`
- `JWT_SECRET`
- `GHCR_TOKEN`
- `DATABASE_URL`
- llaves privadas

El archivo real `/opt/quetxal-tv/.env` existe en la VM, pero no se guarda en Git.


## 9. Conclusión

Ansible automatiza la configuración de las VMs y el despliegue de la aplicación. En este proyecto se usa junto con Terraform y GitHub Actions: Terraform crea infraestructura, Ansible configura y despliega, y Docker Compose ejecuta los servicios de aplicación en la VM APP.
