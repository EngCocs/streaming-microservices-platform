variable "location" { type = string }
variable "media_bucket_name" { type = string }
variable "backup_bucket_name" { type = string }
variable "gcs_service_account_email" { type = string }
variable "db_service_account_email" { type = string }
variable "app_service_account_email" { type = string }
variable "labels" { type = map(string) }
