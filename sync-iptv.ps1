param(
  [int]$Port = 3000,
  [string]$Secret = "",
  [int]$PollSeconds = 2
)

$baseUrl = "http://localhost:$Port"
$startUrl = "$baseUrl/api/sync?async=true"
$statusUrl = "$baseUrl/api/sync"
$headers = @{}
if ($Secret) {
  $headers["x-admin-secret"] = $Secret
}

try {
  Write-Host "[IPTV Sync] Triggering sync on $baseUrl..." -ForegroundColor Cyan
  $null = Invoke-RestMethod -Uri $startUrl -Method POST -Headers $headers -TimeoutSec 15

  while ($true) {
    Start-Sleep -Seconds $PollSeconds
    $res = Invoke-RestMethod -Uri $statusUrl -Method GET -TimeoutSec 10
    $s = $res.stats

    if ($s.status -eq "syncing") {
      $checked = if ($null -ne $s.checkedChannels) { $s.checkedChannels } else { 0 }
      $total = if ($null -ne $s.candidateChannels) { $s.candidateChannels } else { 0 }
      $pct = if ($null -ne $s.progressPercent) { $s.progressPercent } else { 0 }
      $working = if ($null -ne $s.workingChannels) { $s.workingChannels } else { 0 }
      $phase = if ($s.phase) { $s.phase } else { "Syncing" }
      Write-Host ("[{0}] {1} | {2}/{3} ({4}%) | Working: {5}" -f (Get-Date -Format "HH:mm:ss"), $phase, $checked, $total, $pct, $working)
    } elseif ($s.status -eq "completed") {
      Write-Host ""
      Write-Host ("Sync completed! Saved {0} working channels (from {1} streams) at {2}" -f $s.totalChannels, $s.totalStreams, $s.lastSyncTime) -ForegroundColor Green
      break
    } elseif ($s.status -eq "failed") {
      Write-Error ("Sync failed: {0}" -f $s.error)
      exit 1
    }
  }
} catch {
  Write-Error "Could not run IPTV sync on port $Port. Make sure MovieMania is running. $($_.Exception.Message)"
  exit 1
}
