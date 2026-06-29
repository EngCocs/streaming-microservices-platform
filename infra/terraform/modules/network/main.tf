resource "google_compute_network" "this" {
  name                    = var.network_name
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "this" {
  name          = var.subnet_name
  ip_cidr_range = var.subnet_cidr
  region        = var.region
  network       = google_compute_network.this.id

  secondary_ip_range {
    range_name    = "gke-pods"
    ip_cidr_range = var.pods_cidr
  }

  secondary_ip_range {
    range_name    = "gke-services"
    ip_cidr_range = var.services_cidr
  }
}

resource "google_compute_firewall" "allow_internal" {
  name    = "${var.network_name}-allow-internal"
  network = google_compute_network.this.name

  allow {
    protocol = "tcp"
    ports    = ["0-65535"]
  }

  allow {
    protocol = "udp"
    ports    = ["0-65535"]
  }

  allow {
    protocol = "icmp"
  }

  source_ranges = [var.subnet_cidr, var.pods_cidr, var.services_cidr]
}

resource "google_compute_firewall" "allow_ssh" {
  count   = length(var.admin_source_ranges) > 0 ? 1 : 0
  name    = "${var.network_name}-allow-ssh-admin"
  network = google_compute_network.this.name

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = var.admin_source_ranges
  target_tags   = ["quetxal-db", "quetxal-app-vm"]
}

resource "google_compute_firewall" "allow_app_http" {
  name    = "${var.network_name}-allow-app-http"
  network = google_compute_network.this.name

  allow {
    protocol = "tcp"
    ports    = ["80", "443"]
  }

  source_ranges = var.app_http_source_ranges
  target_tags   = ["quetxal-app-vm"]
}

resource "google_compute_firewall" "allow_postgres_private" {
  name    = "${var.network_name}-allow-postgres-private"
  network = google_compute_network.this.name

  allow {
    protocol = "tcp"
    ports    = ["5432"]
  }

  source_ranges = var.db_allowed_cidrs
  target_tags   = ["quetxal-db"]
}
