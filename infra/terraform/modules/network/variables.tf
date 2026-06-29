variable "network_name" { type = string }
variable "subnet_name" { type = string }
variable "subnet_cidr" { type = string }
variable "pods_cidr" { type = string }
variable "services_cidr" { type = string }
variable "region" { type = string }
variable "admin_source_ranges" { type = list(string) }
variable "db_allowed_cidrs" { type = list(string) }
variable "app_http_source_ranges" {
  type    = list(string)
  default = ["0.0.0.0/0"]
}
