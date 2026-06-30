resource "google_service_account" "app" {
  account_id   = var.app_service_account_id
  display_name = "Quetxal TV VM APP"
  description  = "Runtime service account for the Docker Compose application VM."
}

resource "google_compute_instance" "app_vm" {
  name         = var.app_vm_name
  machine_type = var.app_machine_type
  zone         = var.zone
  tags         = ["quetxal-app-vm", "http-server", "https-server"]

  boot_disk {
    initialize_params {
      image = data.google_compute_image.ubuntu_2204.self_link
      size  = var.app_disk_size_gb
      type  = "pd-balanced"
    }
  }

  network_interface {
    network    = var.network_name
    subnetwork = var.subnetwork_name

    access_config {
      // Ephemeral public IP. Promote to static separately if required.
    }
  }

  metadata = {
    enable-oslogin = "TRUE"
  }

  service_account {
    email = google_service_account.app.email
    scopes = [
      "https://www.googleapis.com/auth/cloud-platform"
    ]
  }

  labels = {
    app         = "quetxal-tv"
    component   = "vm-app"
    managed_by  = "terraform"
    environment = "prod"
  }

}
