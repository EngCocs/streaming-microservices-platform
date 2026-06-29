resource "google_service_account" "gke_nodes" {
  account_id   = "quetxal-gke-nodes"
  display_name = "Quetxal TV GKE node service account"
}

resource "google_service_account" "gcs" {
  account_id   = "quetxal-tv-gcs"
  display_name = "Quetxal TV GCS application service account"
}

resource "google_service_account" "cicd" {
  account_id   = "github-actions-gke-release"
  display_name = "GitHub Actions GKE release service account"
}

resource "google_service_account" "db" {
  account_id   = "quetxal-tv-db"
  display_name = "Quetxal TV external database VM service account"
}

resource "google_service_account" "app" {
  account_id   = "quetxal-tv-app"
  display_name = "Quetxal TV Docker Compose app VM service account"
}

resource "google_project_iam_member" "gke_nodes_logging" {
  project = var.project_id
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.gke_nodes.email}"
}

resource "google_project_iam_member" "gke_nodes_metrics" {
  project = var.project_id
  role    = "roles/monitoring.metricWriter"
  member  = "serviceAccount:${google_service_account.gke_nodes.email}"
}

resource "google_project_iam_member" "app_logging" {
  project = var.project_id
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.app.email}"
}

resource "google_project_iam_member" "app_metrics" {
  project = var.project_id
  role    = "roles/monitoring.metricWriter"
  member  = "serviceAccount:${google_service_account.app.email}"
}

resource "google_project_iam_member" "cicd_container_developer" {
  project = var.project_id
  role    = "roles/container.developer"
  member  = "serviceAccount:${google_service_account.cicd.email}"
}
