output "gke_node_service_account_email" {
  value = google_service_account.gke_nodes.email
}

output "gcs_service_account_email" {
  value = google_service_account.gcs.email
}

output "cicd_service_account_email" {
  value = google_service_account.cicd.email
}

output "db_service_account_email" {
  value = google_service_account.db.email
}

output "app_service_account_email" {
  value = google_service_account.app.email
}
