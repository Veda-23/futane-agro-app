# ==============================================================================
# Futane Agro ERP — Safe PostgreSQL Restore Drill (NEVER touches live DB)
# Restores the selected .dump archive into a temporary DB, checks SHA-256,
# prints table count + top row counts, and drops the temporary DB afterward.
# ==============================================================================
param(
    [Parameter(Mandatory = $false)]
    [string]$BackupFile,
    [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }),
    [string]$DbPort = $(if ($env:DB_PORT) { $env:DB_PORT } else { "5432" }),
    [string]$DbUser = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { "postgres" }),
    [switch]$KeepTempDb
)

$ErrorActionPreference = "Stop"

if (-not $env:PGPASSWORD -and $env:DB_PASSWORD) {
    $env:PGPASSWORD = $env:DB_PASSWORD
}

function Resolve-PgTool([string]$ToolName) {
    $cmd = Get-Command $ToolName -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $local = "C:\Users\Vedant\pgsql\bin\$ToolName.exe"
    if (Test-Path $local) { return $local }
    throw "Required PostgreSQL tool '$ToolName' not found in PATH or C:\Users\Vedant\pgsql\bin."
}

$PgRestore = Resolve-PgTool "pg_restore"
$Psql = Resolve-PgTool "psql"

if (-not $BackupFile) {
    $BackupDir = if ($env:ERP_BACKUP_DIR) { $env:ERP_BACKUP_DIR } else { Join-Path (Split-Path $PSScriptRoot -Parent) "backups" }
    $Latest = Get-ChildItem -Path $BackupDir -Filter "*.dump" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $Latest) {
        throw "No .dump files found in $BackupDir"
    }
    $BackupFile = $Latest.FullName
}

if (!(Test-Path $BackupFile)) {
    throw "Backup file not found: $BackupFile"
}

# Verify SHA-256 checksum if sidecar exists
$ChecksumFile = "${BackupFile}.sha256"
if (Test-Path $ChecksumFile) {
    $Expected = (Get-Content $ChecksumFile -TotalCount 1).Split(" ")[0].Trim()
    $Actual = (Get-FileHash -Path $BackupFile -Algorithm SHA256).Hash
    if ($Expected -ne $Actual) {
        throw "SHA-256 checksum MISMATCH! Expected=$Expected Actual=$Actual"
    }
    Write-Host "[OK] SHA-256 checksum verified." -ForegroundColor Green
} else {
    Write-Warning "No .sha256 sidecar found for $BackupFile — skipping checksum check."
}

$TempDb = "futane_restore_drill_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
Write-Host "[INFO] Creating temporary drill database: $TempDb" -ForegroundColor Cyan

try {
    & $Psql -h $DbHost -p $DbPort -U $DbUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE `"$TempDb`";"
    if ($LASTEXITCODE -ne 0) { throw "Failed to create temporary DB $TempDb" }

    Write-Host "[INFO] Restoring archive into $TempDb..." -ForegroundColor Cyan
    & $PgRestore -h $DbHost -p $DbPort -U $DbUser -d $TempDb --no-owner --no-privileges $BackupFile
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "pg_restore returned exit code $LASTEXITCODE (inspect any warnings above)."
    }

    Write-Host "[INFO] Validating table count and key ERP row counts..." -ForegroundColor Cyan
    & $Psql -h $DbHost -p $DbPort -U $DbUser -d $TempDb -c "SELECT count(*) AS public_tables FROM information_schema.tables WHERE table_schema = 'public';"
    & $Psql -h $DbHost -p $DbPort -U $DbUser -d $TempDb -c "SELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS row_count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY row_count DESC LIMIT 10;"
    Write-Host "[OK] Restore drill completed successfully on $TempDb!" -ForegroundColor Green
} finally {
    if (-not $KeepTempDb) {
        Write-Host "[INFO] Dropping temporary drill database: $TempDb" -ForegroundColor Yellow
        & $Psql -h $DbHost -p $DbPort -U $DbUser -d postgres -c "DROP DATABASE IF EXISTS `"$TempDb`" WITH (FORCE);" | Out-Null
    } else {
        Write-Host "[INFO] Keeping temporary DB $TempDb (-KeepTempDb set)." -ForegroundColor Yellow
    }
}
