param(
  [string]$BaseUrl = $env:BASE_URL,
  [int]$TimeoutSeconds = 20
)

if ([string]::IsNullOrWhiteSpace($BaseUrl)) {
  $BaseUrl = "http://8.232.127.115"
}

$ErrorActionPreference = "Stop"
$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("quetxal-smoke-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempDir | Out-Null

function Invoke-SmokeRequest {
  param(
    [string]$Label,
    [string]$Url,
    [string]$OutputPath
  )

  Write-Host "[smoke] ${Label}: ${Url}"
  $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec $TimeoutSeconds
  if ($response.StatusCode -lt 200 -or $response.StatusCode -ge 300) {
    throw "[smoke] ${Label} failed with HTTP $($response.StatusCode)"
  }
  Set-Content -Path $OutputPath -Value $response.Content -Encoding UTF8
  return $response
}

function Find-FirstContentId {
  param([object]$Value)

  if ($null -eq $Value) { return $null }

  if ($Value -is [System.Array]) {
    foreach ($item in $Value) {
      $found = Find-FirstContentId $item
      if ($found) { return $found }
    }
    return $null
  }

  if ($Value -is [pscustomobject]) {
    foreach ($key in @("contentId", "content_id", "id")) {
      if ($Value.PSObject.Properties.Name -contains $key -and $Value.$key) {
        return [string]$Value.$key
      }
    }
    foreach ($key in @("items", "data", "contents", "catalog", "results")) {
      if ($Value.PSObject.Properties.Name -contains $key) {
        $found = Find-FirstContentId $Value.$key
        if ($found) { return $found }
      }
    }
  }

  return $null
}

try {
  Invoke-SmokeRequest -Label "frontend" -Url "$BaseUrl/" -OutputPath (Join-Path $tempDir "frontend.html") | Out-Null
  Invoke-SmokeRequest -Label "gateway docs" -Url "$BaseUrl/docs" -OutputPath (Join-Path $tempDir "docs.json") | Out-Null
  Invoke-SmokeRequest -Label "catalog" -Url "$BaseUrl/api/catalog" -OutputPath (Join-Path $tempDir "catalog.json") | Out-Null

  $catalog = Get-Content -Raw -Path (Join-Path $tempDir "catalog.json") | ConvertFrom-Json
  $firstId = Find-FirstContentId $catalog
  if (-not $firstId) {
    throw "Catalog response did not contain a content id"
  }

  Invoke-SmokeRequest -Label "catalog detail" -Url "$BaseUrl/api/catalog/$firstId" -OutputPath (Join-Path $tempDir "catalog-detail.json") | Out-Null

  $plansUrl = "$BaseUrl/api/plans?currency=GTQ"
  Write-Host "[smoke] plans: $plansUrl"
  try {
    Invoke-SmokeRequest -Label "plans" -Url $plansUrl -OutputPath (Join-Path $tempDir "plans.json") | Out-Null
  } catch {
    if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 404) {
      Write-Host "[smoke] plans endpoint not present; skipping optional check"
    } else {
      throw
    }
  }

  Write-Host "[smoke] completed successfully"
} finally {
  Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue
}
