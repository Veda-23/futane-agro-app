<#
.SYNOPSIS
  One-command PostgreSQL restore script for Futane Agro ERP.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/restore-postgres.ps1 -BackupFile backups\futane_erp_uat_backup_20261129.sql -TargetDb futane_erp_restore_test
#>
param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile,
    [string]$TargetDb = $env:DB_NAME,
    [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }),
    [string]$DbPort = $(if ($env:DB_PORT) { $env:DB_PORT } else { "5432" }),
    [string]$DbUser = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { "futane_app_user" })
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
    Write-Error "Backup file not found: $BackupFile"
    exit 1
}

if (-not $TargetDb) {
    Write-Error "TargetDb or DB_NAME environment variable must be set."
    exit 1
}

if ($env:DB_PASSWORD) {
    $env:PGPASSWORD = $env:DB_PASSWORD
}

Write-Host "[RESTORE] Restoring '$BackupFile' into PostgreSQL database '$TargetDb' on ${DbHost}:${DbPort}..." -ForegroundColor Cyan
& psql -h $DbHost -p $DbPort -U $DbUser -d $TargetDb -v ON_ERROR_STOP=1 -f $BackupFile
if ($LASTEXITCODE -ne 0) {
    Write-Error "psql restore failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

Write-Host "[RESTORE] SUCCESS: Database '$TargetDb' restored cleanly from '$BackupFile'." -ForegroundColor Green
