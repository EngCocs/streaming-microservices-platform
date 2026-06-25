output "media_bucket_name" {
  value = google_storage_bucket.media.name
}

output "backup_bucket_name" {
  value = google_storage_bucket.backups.name
}
