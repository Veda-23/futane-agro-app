# Lightweight health check for `lite` profile (Windows Task Scheduler every 5 minutes)
param(
  [string]$HealthUrl = "http://127.0.0.1:8081/actuator/health"
)

$failCount = 0
for ($i = 1; $i -le 2; $i++) {
  try {
    $res = Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 5
    if ($res.status -eq "UP") {
      Write-Host "[LITE-HEALTH] UP (check $i)"
      exit 0
    }
    $failCount++
  } catch {
    $failCount++
  }
  Start-Sleep -Seconds 5
}

Write-Error "[LITE-HEALTH] CRITICAL: $HealthUrl failed $failCount times in a row!"
exit 1
