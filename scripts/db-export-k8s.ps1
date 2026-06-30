param(
  [string]$Namespace = "quetxal-tv-prod",
  [string]$OutputDir = "db-dumps"
)

$ErrorActionPreference = "Stop"

$databases = @(
  @{ Name = "db_auth"; Deployment = "db-server"; User = "postgres" },
  @{ Name = "db_catalog"; Deployment = "db-server"; User = "postgres" },
  @{ Name = "subscription_fx_db"; Deployment = "subscription-db"; User = "admin_sub" },
  @{ Name = "playback_db"; Deployment = "playback-db"; User = "playback_user" },
  @{ Name = "notification_db"; Deployment = "notification-db"; User = "notification_user" }
)

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

foreach ($db in $databases) {
  $outputFile = Join-Path $OutputDir "$($db.Name).dump"
  Write-Host "[export] $($db.Name) from deployment/$($db.Deployment) -> $outputFile"

  kubectl exec -n $Namespace "deployment/$($db.Deployment)" -- `
    pg_dump -U $db.User -d $db.Name -Fc --no-owner --no-privileges `
    > $outputFile

  if ((Get-Item $outputFile).Length -le 0) {
    throw "Dump file is empty: $outputFile"
  }
}

Write-Host "[export] completed. Store dump files securely; they may contain production data."
