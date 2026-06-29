variable "project_id" {
  description = "GCP project ID where the existing network and the new VM APP live."
  type        = string
}

variable "region" {
  description = "GCP region for regional data sources."
  type        = string
  default     = "us-central1"
}

variable "zone" {
  description = "GCP zone for the VM APP."
  type        = string
  default     = "us-central1-a"
}

variable "app_vm_name" {
  description = "Name of the new Compute Engine VM that runs the Docker Compose application stack."
  type        = string
  default     = "quetxal-tv-app-vm"
}

variable "app_machine_type" {
  description = "Machine type for the VM APP."
  type        = string
  default     = "e2-standard-2"
}

variable "app_disk_size_gb" {
  description = "Boot disk size for the VM APP."
  type        = number
  default     = 30
}

variable "network_name" {
  description = "Existing VPC network name. The current GKE cluster and DB VM are in default."
  type        = string
  default     = "default"
}

variable "subnetwork_name" {
  description = "Existing subnetwork name in var.region. The current GKE cluster and DB VM are in default."
  type        = string
  default     = "default"
}

variable "media_bucket_name" {
  description = "Existing media bucket name used by the application."
  type        = string
}

variable "backup_bucket_name" {
  description = "Existing backups bucket name. Read as a data source only."
  type        = string
}

variable "db_vm_name" {
  description = "Existing Compute Engine VM that runs PostgreSQL."
  type        = string
  default     = "instance-20260609-081520"
}

variable "db_private_ip" {
  description = "Expected private IP for the external PostgreSQL VM."
  type        = string
  default     = "10.128.0.3"
}

variable "app_service_account_id" {
  description = "Service account ID for the VM APP. Import this resource first if it already exists."
  type        = string
  default     = "quetxal-tv-app"
}

variable "app_http_source_ranges" {
  description = "CIDR ranges allowed to reach HTTP/HTTPS on the VM APP."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "allowed_ssh_cidr" {
  description = "Optional CIDR allowed to SSH into the VM APP. Leave empty to avoid creating an SSH firewall rule."
  type        = string
  default     = ""
}

variable "validate_existing_resources" {
  description = "When true, Terraform reads existing network, subnet, buckets and DB VM as data sources. Requires read permissions in GCP."
  type        = bool
  default     = false
}
