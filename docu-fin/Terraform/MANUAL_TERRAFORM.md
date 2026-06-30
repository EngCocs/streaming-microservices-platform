# Manual de infraestructura con Terraform

Proyecto: **Quetxal TV - Software Avanzado - Fase 3**  
Entorno: **Google Cloud Platform + GKE + VM APP + VM BD externa**

---

## 1. Objetivo del manual

Documentar el uso de **Terraform** para aprovisionar infraestructura cloud de forma declarativa. Este manual cubre:

- Marco teórico de Terraform.
- Funcionamiento del archivo de estado.
- Estructura de infraestructura del proyecto.
- Configuración paso a paso.
- Evidencias y capturas requeridas.

---

## 2. Qué es Terraform

**Terraform** es una herramienta de Infraestructura como Código, conocida como **IaC**. Permite definir recursos de infraestructura mediante archivos declarativos, normalmente escritos en lenguaje HCL.

En lugar de crear recursos manualmente desde la consola de Google Cloud, Terraform permite declarar recursos como:

- Redes VPC.
- Subredes.
- Reglas de firewall.
- Clústeres GKE.
- Instancias Compute Engine.
- Service Accounts.
- Buckets de Cloud Storage.
- Permisos IAM.

La ventaja principal es que la infraestructura queda versionada, repetible y auditable.

---

## 3. Cómo funciona Terraform

Terraform trabaja principalmente con estos pasos:

### 3.1 `terraform init`

Inicializa el directorio de trabajo. Descarga proveedores, módulos y prepara el backend de estado.

### 3.2 `terraform validate`

Valida que los archivos `.tf` tengan sintaxis correcta.

### 3.3 `terraform plan`

Compara el estado real de la infraestructura contra lo declarado en código. Muestra qué recursos se crearían, modificarían o eliminarían.

### 3.4 `terraform apply`

Aplica los cambios declarados en el plan. En el proyecto se usó para crear la **VM APP** mediante el root seguro `infra/terraform-vm-app`.

### 3.5 Archivo de estado

Terraform utiliza un archivo de estado, normalmente `terraform.tfstate`, para recordar qué recursos gestiona. Este archivo permite mapear recursos declarados en código con recursos reales en la nube.

**Importante:** el archivo `terraform.tfstate` puede contener información sensible y no debe subirse al repositorio. En este proyecto se agregó protección en `.gitignore` para evitar subir:

```text
*.tfstate
*.tfstate.*
.terraform/
```

---

## 4. Infraestructura del proyecto

La arquitectura final considera:

```text
GCP
├── GKE Cluster
│   ├── frontend
│   ├── gateway
│   ├── microservicios
│   ├── redis
│   ├── CronJob de cuentas inactivas
│   ├── ELK
│   └── Prometheus/Grafana
│
├── VM BD externa
│   └── PostgreSQL
│       ├── db_auth
│       ├── db_catalog
│       ├── subscription_fx_db
│       ├── playback_db
│       └── notification_db
│
└── VM APP
    └── Docker Compose
        ├── frontend
        ├── gateway
        ├── microservicios
        ├── redis
        └── reverse-proxy
```

Datos usados en la implementación:

```text
Proyecto GCP: project-4b24b3bf-1e2c-41b8-b73
Región: us-central1
Cluster GKE: quetxal-tv-release
Namespace app: quetxal-tv-prod
VM APP: quetxal-tv-app-vm
VM APP IP externa: 104.197.197.169
VM APP IP interna: 10.128.0.13
VM BD: instance-20260609-081520
VM BD IP privada: 10.128.0.3
Bucket media: quetxal-tv-media-project-4b24b3bf-1e2c-41b8-b73
```

---

## 5. Roots de Terraform utilizados

En el repositorio existen dos contextos relevantes:

### 5.1 Root general de infraestructura

Ruta:

```text
infra/terraform
```

Este root documenta y organiza componentes de infraestructura general, como red, almacenamiento, service accounts y recursos principales.

### 5.2 Root seguro para VM APP

Ruta:

```text
infra/terraform-vm-app
```

Este root se usó para crear de forma controlada la VM APP sin modificar recursos del clúster GKE ni bases de datos.

Recursos creados por este root:

- `google_compute_instance.app_vm`
- `google_compute_firewall.app_http_https`
- `google_compute_firewall.app_ssh[0]`
- `google_service_account.app`
- `google_project_iam_member.app_logging`
- `google_project_iam_member.app_metrics`
- `google_storage_bucket_iam_member.app_media_object_user`

---

## 6. Configuración paso a paso

### 6.1 Ingresar al repositorio

```cmd
cd C:\Users\pscha\Desktop\SA\SA_PROYECTO_G2
```

### 6.2 Configurar proyecto de GCP

```cmd
gcloud config set project project-4b24b3bf-1e2c-41b8-b73
```

Verificar:

```cmd
gcloud config list
```

![alt text](image-1.png)


---

### 6.3 Inicializar Terraform para VM APP

```cmd
cd C:\Users\pscha\Desktop\SA\SA_PROYECTO_G2\infra\terraform-vm-app
terraform init
```

**Captura requerida:** salida exitosa de `terraform init`.

---

### 6.4 Validar Terraform

```cmd
terraform validate
```

Resultado esperado:

```text
Success! The configuration is valid.
```

![alt text](image.png)

---

### 6.5 Revisar plan de Terraform

```cmd
terraform plan ^
-var="project_id=project-4b24b3bf-1e2c-41b8-b73" ^
-var="media_bucket_name=quetxal-tv-media-project-4b24b3bf-1e2c-41b8-b73" ^
-var="backup_bucket_name=quetxal-tv-backups-project-4b24b3bf-1e2c-41b8-b73" ^
-var="db_private_ip=10.128.0.3" ^
-var="allowed_ssh_cidr=190.14.140.43/32"
```

Después de haber aplicado la infraestructura, el resultado esperado es:

```text
No changes. Your infrastructure matches the configuration.
```

![alt text](image-2.png)


---

### 6.6 Ver outputs de Terraform

```cmd
terraform output
```

Debe mostrar datos como IP externa, IP interna y nombre de VM APP.

![alt text](image-3.png)


---

## 7. Evidenciar recursos en Google Cloud

### 7.1 VM APP

Comando:

```cmd
gcloud compute instances describe quetxal-tv-app-vm --zone us-central1-a --format="table(name,zone,status,networkInterfaces[0].networkIP,networkInterfaces[0].accessConfigs[0].natIP)"
```

![alt text](image-4.png)

Guardar como:


---

### 7.2 VM BD externa

Comando:

```cmd
gcloud compute instances describe instance-20260609-081520 --zone us-central1-f --format="table(name,zone,status,networkInterfaces[0].networkIP)"
```

![alt text](image-5.png)



---

### 7.3 Clúster GKE

Comando:

```cmd
gcloud container clusters list
```

![alt text](image-6.png)



---

### 7.4 Firewalls

Comando:

```cmd
gcloud compute firewall-rules list --filter="name~quetxal OR name~app" --format="table(name,network,direction,allowed,sourceRanges)"
```

![alt text](image-7.png)


---

### 7.5 Service Account de VM APP

Comando:

```cmd
gcloud iam service-accounts list --filter="email~quetxal-tv-app" --format="table(email,displayName)"
```

![alt text](image-8.png)


---

### 7.6 Buckets

Comando:

```cmd
gcloud storage buckets list --filter="name:quetxal-tv" --format="table(name,location,storageClass)"
```

![alt text](image-9.png)


---

## 8. Nota sobre destrucción y reconstrucción

Para una demostración real de reconstrucción desde cero, se debe trabajar con una ventana controlada, respaldo de base de datos y aprobación del equipo. En producción no se recomienda eliminar recursos sin autorización.

La evidencia segura de idempotencia es:

```cmd
terraform plan
```

con salida:

```text
No changes. Your infrastructure matches the configuration.
```

Esto demuestra que la infraestructura activa coincide con el código IaC.


## 10. Conclusión

Terraform permitió definir y controlar la infraestructura cloud del proyecto. En particular, el root seguro `infra/terraform-vm-app` permitió crear la VM APP con firewall, permisos y service account sin afectar el clúster GKE ni las bases de datos externas.
