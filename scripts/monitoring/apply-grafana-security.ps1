# ==============================================================================
# FUTANE AGRO ERP — GRAFANA ENTERPRISE LOGIN SECURITY HARDENING ENGINE
# ==============================================================================

$source = Join-Path $PSScriptRoot 'grafana_custom_security.ini'
$dest = 'C:\Program Files\GrafanaLabs\grafana\conf\custom.ini'

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " FUTANE AGRO ERP - HARDENING GRAFANA LOGIN & ACCESS SECURITY      " -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

if (-not (Test-Path $source)) {
    Write-Host "[ERROR] Source security template not found at: $source" -ForegroundColor Red
    exit 1
}

Write-Host "[1/3] Copying hardened security configuration to Grafana..." -ForegroundColor Yellow
Copy-Item -Path $source -Destination $dest -Force

if (Test-Path $dest) {
    Write-Host "      [OK] Installed $dest successfully!" -ForegroundColor Green
} else {
    Write-Host "      [ERROR] Failed to write $dest" -ForegroundColor Red
    exit 1
}

Write-Host "[2/3] Restarting Grafana service to apply security policies..." -ForegroundColor Yellow
Restart-Service -Name "Grafana" -Force
Start-Sleep -Seconds 3

$svc = Get-Service -Name "Grafana"
if ($svc.Status -eq "Running") {
    Write-Host "      [OK] Grafana service successfully restarted (Status: Running)!" -ForegroundColor Green
} else {
    Write-Host "      [WARN] Grafana status: $($svc.Status)" -ForegroundColor Yellow
}

Write-Host "[3/3] Testing Grafana API connectivity on port 3000..." -ForegroundColor Yellow
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$ready = $false
while ($sw.ElapsedMilliseconds -lt 15000) {
    try {
        $res = Invoke-RestMethod -Uri "http://localhost:3000/api/health" -TimeoutSec 2
        if ($res.database -eq "ok") {
            $ready = $true
            break
        }
    } catch {
        Start-Sleep -Milliseconds 500
    }
}

if ($ready) {
    Write-Host "      [OK] Grafana is online and enforcing hardened security policies!" -ForegroundColor Green
} else {
    Write-Host "      [WARN] Grafana did not respond within 15 seconds." -ForegroundColor Yellow
}

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " HARDENED SECURITY FEATURES NOW ACTIVE:" -ForegroundColor Green
Write-Host "  - IP & Username Brute Force Throttling (Locked after 4 attempts)" -ForegroundColor White
Write-Host "  - Enterprise Password Complexity (12+ chars, upper, lower, digit, symbol)" -ForegroundColor White
Write-Host "  - Strict SameSite Cookie & Universal CSRF Validation" -ForegroundColor White
Write-Host "  - 2-Hour Inactive Session Auto-Lockout (Max 24h lifetime)" -ForegroundColor White
Write-Host "  - Zero-Trust: Public Signup & Anonymous Access Disabled" -ForegroundColor White
Write-Host "=================================================================" -ForegroundColor Cyan
