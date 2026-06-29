output "network_name" {
  description = "Created VPC network name."
  value       = module.network.network_name
}

output "subnet_name" {
  description = "Created subnet name."
  value       = module.network.subnet_name
}

output "gke_cluster_name" {
  description = "GKE cluster name."
  value       = module.gke.cluster_name
}

output "gke_cluster_location" {
  description = "GKE cluster zone."
  value       = module.gke.cluster_location
}

output "db_private_ip" {
  description = "Private IP of the external PostgreSQL VM."
  value       = module.compute_db.private_ip
}

output "app_vm_name" {
  description = "Compute Engine VM name for the Docker Compose application deployment."
  value       = module.compute_app.name
}

output "app_vm_external_ip" {
  description = "External IP of the Docker Compose application VM."
  value       = module.compute_app.external_ip
}

output "app_vm_internal_ip" {
  description = "Internal IP of the Docker Compose application VM."
  value       = module.compute_app.internal_ip
}

output "db_vm_internal_ip" {
  description = "Private IP of the external PostgreSQL VM."
  value       = module.compute_db.private_ip
}

output "media_bucket_name" {
  description = "GCS media bucket name."
  value       = module.storage.media_bucket_name
}

output "backup_bucket_name" {
  description = "GCS backup bucket name."
  value       = module.storage.backup_bucket_name
}

output "gke_node_service_account_email" {
  description = "Service account used by GKE nodes."
  value       = module.service_accounts.gke_node_service_account_email
}

output "gcs_service_account_email" {
  description = "Service account intended for Workload Identity GCS access."
  value       = module.service_accounts.gcs_service_account_email
}

output "cicd_service_account_email" {
  description = "Service account intended for GitHub OIDC CI/CD."
  value       = module.service_accounts.cicd_service_account_email
}

output "app_service_account_email" {
  description = "Service account used by the Docker Compose application VM."
  value       = module.service_accounts.app_service_account_email
}
