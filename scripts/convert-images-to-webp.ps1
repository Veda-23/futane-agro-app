# ==============================================================================
# Futane Agro ERP — Repeatable Static Image to WebP Converter
# Skips favicons, tiny icons (< 15 KB), and SVGs. Reports before/after sizes.
# Requires `cwebp` (Google libwebp) in PATH. Does NOT delete original files.
# ==============================================================================
param(
    [string[]]$TargetDirs = @(
        (Join-Path (Split-Path $PSScriptRoot -Parent) "frontend\src\assets"),
        (Join-Path (Split-Path $PSScriptRoot -Parent) "storefront")
    ),
    [int]$Quality = 82,
    [int]$MinSizeKB = 15
)

$ErrorActionPreference = "Stop"

$Cwebp = Get-Command cwebp -ErrorAction SilentlyContinue
if (-not $Cwebp) {
    Write-Error "cwebp not found in PATH. Install libwebp (e.g. 'winget install Google.Libwebp' or 'apt install webp') and re-run."
    exit 1
}

$TotalBefore = 0
$TotalAfter = 0
$Converted = 0

foreach ($dir in $TargetDirs) {
    if (!(Test-Path $dir)) { continue }
    $images = Get-ChildItem -Path $dir -Recurse -File -Include *.png,*.jpg,*.jpeg |
        Where-Object {
            $_.Name -notmatch "favicon" -and ($_.Length / 1KB) -ge $MinSizeKB
        }

    foreach ($img in $images) {
        $outFile = [System.IO.Path]::ChangeExtension($img.FullName, ".webp")
        & $Cwebp.Source -q $Quality $img.FullName -o $outFile | Out-Null
        if ($LASTEXITCODE -eq 0 -and (Test-Path $outFile)) {
            $beforeKB = [Math]::Round($img.Length / 1KB, 2)
            $afterKB = [Math]::Round((Get-Item $outFile).Length / 1KB, 2)
            $savingsPct = if ($beforeKB -gt 0) { [Math]::Round((1 - ($afterKB / $beforeKB)) * 100, 1) } else { 0 }
            $TotalBefore += $beforeKB
            $TotalAfter += $afterKB
            $Converted++
            Write-Host "[OK] $($img.Name): ${beforeKB} KB -> ${afterKB} KB (${savingsPct}% smaller)" -ForegroundColor Green
        }
    }
}

if ($Converted -eq 0) {
    Write-Host "[INFO] No PNG/JPEG assets >= ${MinSizeKB} KB found to convert." -ForegroundColor Cyan
} else {
    Write-Host "[DONE] Converted $Converted file(s): $([Math]::Round($TotalBefore,2)) KB -> $([Math]::Round($TotalAfter,2)) KB." -ForegroundColor Green
}
