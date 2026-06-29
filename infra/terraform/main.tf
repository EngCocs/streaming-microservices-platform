locals {
  labels = merge(var.labels, {
    environment = var.environment
    managed_by  = "terraform"
  })
}

module "service_accounts" {
  source     = "./modules/service-accounts"
  project_id = var.project_id
}

module "network" {
  source                 = "./modules/network"
  network_name           = var.network_name
  subnet_name            = var.subnet_name
  subnet_cidr            = var.subnet_cidr
  pods_cidr              = var.pods_cidr
  services_cidr          = var.services_cidr
  region                 = var.region
  admin_source_ranges    = var.admin_source_ranges
  db_allowed_cidrs       = var.db_allowed_cidrs
  app_http_source_ranges = var.app_http_source_ranges
}

module "gke" {
  source                     = "./modules/gke"
  project_id                 = var.project_id
  region                     = var.region
  zone                       = var.zone
  cluster_name               = var.gke_cluster_name
  network_self_link          = module.network.network_self_link
  subnet_self_link           = module.network.subnet_self_link
  pods_range_name            = module.network.pods_range_name
  services_range_name        = module.network.services_range_name
  node_count                 = var.gke_node_count
  node_machine_type          = var.gke_node_machine_type
  node_service_account_email = module.service_accounts.gke_node_service_account_email
  labels                     = local.labels
}

module "compute_db" {
  source                = "./modules/compute-db"
  name                  = var.db_vm_name
  zone                  = var.zone
  machine_type          = var.db_machine_type
  boot_disk_size_gb     = var.db_boot_disk_size_gb
  network_self_link     = module.network.network_self_link
  subnet_self_link      = module.network.subnet_self_link
  service_account_email = module.service_accounts.db_service_account_email
  labels                = local.labels
}

module "compute_app" {
  source                = "./modules/compute-app"
  name                  = var.app_vm_name
  zone                  = var.zone
  machine_type          = var.app_machine_type
  boot_disk_size_gb     = var.app_boot_disk_size_gb
  network_self_link     = module.network.network_self_link
  subnet_self_link      = module.network.subnet_self_link
  service_account_email = module.service_accounts.app_service_account_email
  labels                = local.labels
}

module "storage" {
  source                    = "./modules/storage"
  location                  = var.region
  media_bucket_name         = var.media_bucket_name
  backup_bucket_name        = var.backup_bucket_name
  gcs_service_account_email = module.service_accounts.gcs_service_account_email
  db_service_account_email  = module.service_accounts.db_service_account_email
  app_service_account_email = module.service_accounts.app_service_account_email
  labels                    = local.labels
}
