# Wrapper delegating to the PostgreSQL secure backup script (no hardcoded credentials).
$Target = Join-Path $PSScriptRoot "scripts\backup-database-secure.ps1"
if (!(Test-Path $Target)) {
    Write-Error "Missing script: $Target"
    exit 1
}
$RepoBackupDir = Join-Path $PSScriptRoot "backups"
& $Target -BackupDir $RepoBackupDir @args
exit $LASTEXITCODE
