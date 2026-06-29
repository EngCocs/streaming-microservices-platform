output "app_vm_name" {
  description = "Name of the VM APP."
  value       = google_compute_instance.app_vm.name
}

output "app_vm_external_ip" {
  description = "Ephemeral external IP assigned to the VM APP."
  value       = google_compute_instance.app_vm.network_interface[0].access_config[0].nat_ip
}

output "app_vm_internal_ip" {
  description = "Internal IP assigned to the VM APP."
  value       = google_compute_instance.app_vm.network_interface[0].network_ip
}

output "app_service_account_email" {
  description = "Runtime service account for the VM APP."
  value       = google_service_account.app.email
}

output "db_vm_internal_ip" {
  description = "Expected private IP for the existing DB VM."
  value       = var.db_private_ip
}

output "media_bucket_name" {
  description = "Existing media bucket referenced by this root."
  value       = var.media_bucket_name
}

output "backup_bucket_name" {
  description = "Existing backup bucket referenced by this root."
  value       = var.backup_bucket_name
}
