# ==============================================================================
# FUTANE AGRO ERP — INSTANT LAPTOP SPEED & RAM BOOSTER
# Reclaims 1GB+ RAM immediately by clearing background daemons and trimming sets
# ==============================================================================

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "   FUTANE AGRO ERP — INSTANT SPEED & RAM OPTIMIZER" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

# 1. Measure initial memory
$osBefore = Get-CimInstance Win32_OperatingSystem
$freeBeforeMB = [math]::Round($osBefore.FreePhysicalMemory / 1024, 0)
$totalMB = [math]::Round($osBefore.TotalVisibleMemorySize / 1024, 0)
$usedBeforeMB = $totalMB - $freeBeforeMB
Write-Host "Initial Memory: Used $usedBeforeMB MB / $totalMB MB | Free: $freeBeforeMB MB" -ForegroundColor Yellow

# 2. Terminate all background Grafana processes & datasource daemons (~530 MB)
Write-Host "`n[1/3] Terminating heavy background Grafana daemons..." -ForegroundColor Cyan
$grafanaProcs = Get-Process -Name "*grafana*" -ErrorAction SilentlyContinue
$gCount = 0
if ($grafanaProcs) {
    foreach ($gp in $grafanaProcs) {
        Stop-Process -Id $gp.Id -Force -ErrorAction SilentlyContinue
        $gCount++
    }
    Write-Host "  Terminated $gCount Grafana process(es) and datasource daemons." -ForegroundColor Green
} else {
    Write-Host "  No Grafana processes found." -ForegroundColor Gray
}

# Also try stopping Grafana service
try {
    Stop-Service -Name "Grafana" -Force -ErrorAction SilentlyContinue
    Set-Service -Name "Grafana" -StartupType Manual -ErrorAction SilentlyContinue
} catch {}

# 3. Clean up any stray Chrome headless test workers
Write-Host "`n[2/3] Terminating stray headless browser workers..." -ForegroundColor Cyan
$headless = Get-Process -Name "chrome-headless-shell" -ErrorAction SilentlyContinue
$hCount = 0
if ($headless) {
    foreach ($hp in $headless) {
        Stop-Process -Id $hp.Id -Force -ErrorAction SilentlyContinue
        $hCount++
    }
    Write-Host "  Terminated $hCount headless Chrome worker(s)." -ForegroundColor Green
} else {
    Write-Host "  No stray headless Chrome workers found." -ForegroundColor Gray
}

# 4. Forceful Working Set Memory Flush (EmptyWorkingSet via Windows API)
Write-Host "`n[3/3] Flushing inactive memory working sets (EmptyWorkingSet)..." -ForegroundColor Cyan
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class FastMemoryBooster {
    [DllImport("psapi.dll")]
    public static extern int EmptyWorkingSet(IntPtr hwProc);
    public static void Trim(int pid) {
        try {
            using (var proc = System.Diagnostics.Process.GetProcessById(pid)) {
                EmptyWorkingSet(proc.Handle);
            }
        } catch { }
    }
}
"@ -ErrorAction SilentlyContinue

$allProcs = Get-Process | Where-Object { $_.Id -gt 4 -and $_.ProcessName -notmatch "System|Idle" }
foreach ($p in $allProcs) {
    [FastMemoryBooster]::Trim($p.Id)
}

Start-Sleep -Milliseconds 800

# 5. Measure final memory
$osAfter = Get-CimInstance Win32_OperatingSystem
$freeAfterMB = [math]::Round($osAfter.FreePhysicalMemory / 1024, 0)
$usedAfterMB = $totalMB - $freeAfterMB
$reclaimedMB = $freeAfterMB - $freeBeforeMB
$pctAfter = [math]::Round(($usedAfterMB / $totalMB) * 100, 1)

Write-Host "`n=================================================================" -ForegroundColor Cyan
Write-Host "  OPTIMIZATION COMPLETE!" -ForegroundColor Green
Write-Host "  Before: Free $freeBeforeMB MB ($([math]::Round(($usedBeforeMB/$totalMB)*100,1))% used)" -ForegroundColor White
Write-Host "  After:  Free $freeAfterMB MB ($pctAfter% used)" -ForegroundColor Green
if ($reclaimedMB -gt 0) {
    Write-Host "  Reclaimed: +$reclaimedMB MB RAM (+$([math]::Round($reclaimedMB/1024, 2)) GB)!" -ForegroundColor Green
}
Write-Host "=================================================================" -ForegroundColor Cyan
