param(
  [Parameter(Mandatory = $true)]
  [string]$ExternalHost,

  [int]$ExternalPort = 5432,

  [string]$Namespace = "quetxal-tv-prod",

  [string]$CheckPodName = "external-db-connectivity-check"
)

$ErrorActionPreference = "Stop"

Write-Host "[connectivity] Checking TCP/PostgreSQL reachability from inside GKE namespace $Namespace"
Write-Host "[connectivity] Target: ${ExternalHost}:${ExternalPort}"

kubectl run $CheckPodName `
  -n $Namespace `
  --rm `
  -i `
  --restart=Never `
  --image=postgres:15-alpine `
  --command -- pg_isready -h $ExternalHost -p $ExternalPort

Write-Host "[connectivity] completed"
