param(
  [int]$Port = 3001,
  [int]$TimeoutSeconds = 3600
)

$baseUrl = "http://localhost:$Port"
$syncUrl = "$baseUrl/api/sync"

try {
  Write-Host "Starting IPTV sync on MovieMania port $Port..."
  $result = Invoke-WebRequest -Uri $syncUrl -Method POST -UseBasicParsing -TimeoutSec $TimeoutSeconds
  Write-Output $result.Content
} catch {
  Write-Error "Could not run IPTV sync. Make sure MovieMania is already running on port $Port. $($_.Exception.Message)"
  exit 1
}
