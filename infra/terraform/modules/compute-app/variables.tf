variable "name" { type = string }
variable "zone" { type = string }
variable "machine_type" { type = string }
variable "boot_disk_size_gb" { type = number }
variable "network_self_link" { type = string }
variable "subnet_self_link" { type = string }
variable "service_account_email" { type = string }
variable "labels" { type = map(string) }
variable "tags" {
  type    = list(string)
  default = ["quetxal-app-vm", "http-server", "https-server"]
}
