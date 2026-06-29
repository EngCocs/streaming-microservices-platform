data "google_compute_network" "existing" {
  count = var.validate_existing_resources ? 1 : 0
  name  = var.network_name
}

data "google_compute_subnetwork" "existing" {
  count  = var.validate_existing_resources ? 1 : 0
  name   = var.subnetwork_name
  region = var.region
}

data "google_storage_bucket" "media" {
  count = var.validate_existing_resources ? 1 : 0
  name  = var.media_bucket_name
}

data "google_storage_bucket" "backups" {
  count = var.validate_existing_resources ? 1 : 0
  name  = var.backup_bucket_name
}

data "google_compute_instance" "db" {
  count = var.validate_existing_resources ? 1 : 0
  name  = var.db_vm_name
  zone  = var.zone
}

data "google_compute_image" "ubuntu_2204" {
  family  = "ubuntu-2204-lts"
  project = "ubuntu-os-cloud"
}
