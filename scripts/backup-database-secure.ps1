# ==============================================================================
# Futane Agro ERP — Automated PostgreSQL Backup Script (Zero Hardcoded Secrets)
# Produces: timestamped pg_dump custom-format (-Fc) + SHA-256 integrity file
# Validates archive via `pg_restore --list` and enforces retention pruning.
# ==============================================================================
param(
    [string]$BackupDir = $(if ($env:ERP_BACKUP_DIR) { $env:ERP_BACKUP_DIR } else { Join-Path (Split-Path $PSScriptRoot -Parent) "backups" }),
    [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }),
    [string]$DbPort = $(if ($env:DB_PORT) { $env:DB_PORT } else { "5432" }),
    [string]$DbName = $(if ($env:DB_NAME) { $env:DB_NAME } else { "futane_erp_uat" }),
    [string]$DbUser = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { "postgres" }),
    [int]$RetentionDays = $(if ($env:ERP_BACKUP_RETENTION_DAYS) { [int]$env:ERP_BACKUP_RETENTION_DAYS } else { 30 }),
    [string]$SecondaryDir = $env:ERP_BACKUP_SECONDARY_DIR
)

$ErrorActionPreference = "Stop"

# Ensure password is supplied via environment variable (DB_PASSWORD or PGPASSWORD) — never hardcoded
if (-not $env:PGPASSWORD -and $env:DB_PASSWORD) {
    $env:PGPASSWORD = $env:DB_PASSWORD
}
if (-not $env:PGPASSWORD) {
    Write-Warning "PGPASSWORD / DB_PASSWORD not set. pg_dump will rely on .pgpass / trust auth or prompt interactively."
}

if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

# Resolve pg_dump / pg_restore (PATH or local pgsql install from BCP_DR_PLAN.md)
function Resolve-PgTool([string]$ToolName) {
    $cmd = Get-Command $ToolName -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $local = "C:\Users\Vedant\pgsql\bin\$ToolName.exe"
    if (Test-Path $local) { return $local }
    throw "Required PostgreSQL tool '$ToolName' not found in PATH or C:\Users\Vedant\pgsql\bin."
}

$PgDump = Resolve-PgTool "pg_dump"
$PgRestore = Resolve-PgTool "pg_restore"

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFile = Join-Path $BackupDir "${DbName}_backup_${Timestamp}.dump"
$ChecksumFile = "${BackupFile}.sha256"
$LogFile = Join-Path $BackupDir "backup.log"

function Write-Log([string]$Level, [string]$Message) {
    $Line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [$Level] $Message"
    Write-Host $Line
    Add-Content -Path $LogFile -Value $Line
}

try {
    Write-Log "INFO" "Starting PostgreSQL custom-format backup for '$DbName' on ${DbHost}:${DbPort}..."
    & $PgDump -h $DbHost -p $DbPort -U $DbUser -Fc -f $BackupFile $DbName
    if ($LASTEXITCODE -ne 0 -or !(Test-Path $BackupFile)) {
        throw "pg_dump failed with exit code $LASTEXITCODE"
    }

    # Verify archive structure
    & $PgRestore --list $BackupFile | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "pg_restore --list integrity verification failed for $BackupFile"
    }

    # Generate SHA-256 checksum
    $Hash = (Get-FileHash -Path $BackupFile -Algorithm SHA256).Hash
    "$Hash  $(Split-Path $BackupFile -Leaf)" | Set-Content -Path $ChecksumFile -Encoding ASCII
    $SizeMB = [Math]::Round((Get-Item $BackupFile).Length / 1MB, 2)
    Write-Log "INFO" "Backup verified: $BackupFile (${SizeMB} MB, SHA256=$Hash)"

    # Optional 3-2-1 secondary/offsite copy
    if ($SecondaryDir) {
        if (!(Test-Path $SecondaryDir)) {
            New-Item -ItemType Directory -Path $SecondaryDir -Force | Out-Null
        }
        Copy-Item -Path $BackupFile -Destination $SecondaryDir -Force
        Copy-Item -Path $ChecksumFile -Destination $SecondaryDir -Force
        Write-Log "INFO" "Copied backup + checksum to secondary location: $SecondaryDir"
    }

    # Enforce retention policy
    $Cutoff = (Get-Date).AddDays(-$RetentionDays)
    $Expired = Get-ChildItem -Path $BackupDir -Filter "*.dump*" | Where-Object { $_.LastWriteTime -lt $Cutoff }
    foreach ($file in $Expired) {
        Remove-Item -Path $file.FullName -Force
        Write-Log "INFO" "Pruned expired backup file: $($file.Name)"
    }

    Write-Log "INFO" "Backup completed successfully (retention=${RetentionDays}d)."
    exit 0
} catch {
    Write-Log "ERROR" "Backup FAILED: $($_.Exception.Message)"
    exit 1
}
