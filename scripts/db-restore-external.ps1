param(
  [Parameter(Mandatory = $true)]
  [string]$ExternalHost,

  [int]$ExternalPort = 5432,

  [string]$DumpDir = "db-dumps",

  [string]$AdminUser = "postgres"
)

$ErrorActionPreference = "Stop"

$databases = @(
  @{ Name = "db_auth"; Owner = "postgres"; File = "db_auth.dump" },
  @{ Name = "db_catalog"; Owner = "postgres"; File = "db_catalog.dump" },
  @{ Name = "subscription_fx_db"; Owner = "admin_sub"; File = "subscription_fx_db.dump" },
  @{ Name = "playback_db"; Owner = "playback_user"; File = "playback_db.dump" },
  @{ Name = "notification_db"; Owner = "notification_user"; File = "notification_db.dump" }
)

Write-Host "[restore] This script requires local psql/pg_restore and a valid PGPASSWORD in the current shell."
Write-Host "[restore] Target: ${ExternalHost}:${ExternalPort}"

foreach ($db in $databases) {
  $dumpFile = Join-Path $DumpDir $db.File
  if (-not (Test-Path $dumpFile)) {
    throw "Missing dump file: $dumpFile"
  }

  Write-Host "[restore] ensuring database $($db.Name)"
  psql -h $ExternalHost -p $ExternalPort -U $AdminUser -d postgres -v ON_ERROR_STOP=1 `
    -c "SELECT 'CREATE DATABASE $($db.Name) OWNER $($db.Owner)' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$($db.Name)')\gexec"

  Write-Host "[restore] restoring $dumpFile into $($db.Name)"
  pg_restore -h $ExternalHost -p $ExternalPort -U $AdminUser -d $db.Name --clean --if-exists --no-owner --no-privileges $dumpFile
}

Write-Host "[restore] completed. Validate counts before switching Kubernetes workloads."
