variable "project_id" {
  description = "GCP project ID."
  type        = string
}

variable "region" {
  description = "Primary GCP region."
  type        = string
  default     = "us-central1"
}

variable "zone" {
  description = "Primary GCP zone."
  type        = string
  default     = "us-central1-f"
}

variable "environment" {
  description = "Environment name used in labels and resource names."
  type        = string
  default     = "prod"
}

variable "network_name" {
  description = "VPC network name."
  type        = string
  default     = "quetxal-tv-vpc"
}

variable "subnet_name" {
  description = "Subnet name."
  type        = string
  default     = "quetxal-tv-subnet"
}

variable "subnet_cidr" {
  description = "Primary subnet CIDR."
  type        = string
  default     = "10.10.0.0/20"
}

variable "pods_cidr" {
  description = "Secondary range CIDR for GKE Pods."
  type        = string
  default     = "10.20.0.0/16"
}

variable "services_cidr" {
  description = "Secondary range CIDR for GKE Services."
  type        = string
  default     = "10.30.0.0/20"
}

variable "admin_source_ranges" {
  description = "CIDR ranges allowed to SSH to Compute Engine VMs. Replace in tfvars."
  type        = list(string)
  default     = []
}

variable "gke_cluster_name" {
  description = "GKE cluster name."
  type        = string
  default     = "quetxal-tv-release"
}

variable "gke_node_count" {
  description = "Initial node count for the default node pool."
  type        = number
  default     = 2
}

variable "gke_node_machine_type" {
  description = "Machine type for GKE nodes."
  type        = string
  default     = "e2-standard-2"
}

variable "db_vm_name" {
  description = "Compute Engine VM name for external PostgreSQL."
  type        = string
  default     = "quetxal-tv-db"
}

variable "db_machine_type" {
  description = "Machine type for the external database VM."
  type        = string
  default     = "e2-standard-2"
}

variable "db_boot_disk_size_gb" {
  description = "Boot disk size for the database VM."
  type        = number
  default     = 50
}

variable "app_vm_name" {
  description = "Compute Engine VM name for the Docker Compose application deployment."
  type        = string
  default     = "quetxal-tv-app-vm"
}

variable "app_machine_type" {
  description = "Machine type for the Docker Compose application VM."
  type        = string
  default     = "e2-standard-2"
}

variable "app_boot_disk_size_gb" {
  description = "Boot disk size for the Docker Compose application VM."
  type        = number
  default     = 30
}

variable "db_allowed_cidrs" {
  description = "CIDR ranges allowed to reach PostgreSQL on the DB VM."
  type        = list(string)
  default     = ["10.10.0.0/20"]
}

variable "app_http_source_ranges" {
  description = "CIDR ranges allowed to reach HTTP/HTTPS on the Docker Compose application VM."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "media_bucket_name" {
  description = "GCS bucket for public media objects."
  type        = string
}

variable "backup_bucket_name" {
  description = "GCS bucket for database backups."
  type        = string
}

variable "labels" {
  description = "Common labels applied to supported resources."
  type        = map(string)
  default = {
    app = "quetxal-tv"
  }
}
