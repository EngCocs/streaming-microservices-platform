resource "google_compute_firewall" "app_http_https" {
  name        = "${var.app_vm_name}-http-https"
  network     = var.network_name
  description = "Allow public HTTP/HTTPS to the Quetxal TV VM APP reverse proxy."

  allow {
    protocol = "tcp"
    ports    = ["80", "443"]
  }

  source_ranges = var.app_http_source_ranges
  target_tags   = ["quetxal-app-vm"]
}

resource "google_compute_firewall" "app_ssh" {
  count       = var.allowed_ssh_cidr == "" ? 0 : 1
  name        = "${var.app_vm_name}-ssh"
  network     = var.network_name
  description = "Allow SSH to the Quetxal TV VM APP from a controlled CIDR."

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = [var.allowed_ssh_cidr]
  target_tags   = ["quetxal-app-vm"]
}
