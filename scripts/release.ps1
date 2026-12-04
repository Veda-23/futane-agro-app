param(
  [string]$Version = "",
  [switch]$DryRun,
  [switch]$SkipTests
)

$ErrorActionPreference = "Stop"
$Root = (Get-Location).Path
$env:NODE_OPTIONS = "--max-old-space-size=1536"

Write-Host "=== Futane Agro ERP Release Pipeline (Windows) ===" -ForegroundColor Cyan
if ($DryRun) { Write-Host "[MODE] DRY-RUN enabled (no git tag push, simulated backup check if pg_dump offline)" -ForegroundColor Yellow }

# 1. Sync Version
if ($Version) {
  node scripts\sync-version.mjs $Version
} else {
  node scripts\sync-version.mjs
}
if ($LASTEXITCODE -ne 0) { throw "Version sync failed" }
$TargetVersion = (Get-Content VERSION -Raw).Trim()
$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$ReleaseDir = Join-Path $Root "releases\v$TargetVersion"

# Load .env if present for DB credentials
if (Test-Path ".env") {
  Get-Content .env | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
      $p = $line.Split('=', 2)
      [System.Environment]::SetEnvironmentVariable($p[0].Trim(), $p[1].Trim(), 'Process')
    }
  }
}

# 2. Pre-deploy Database Backup (refuse to continue if backup fails in non-dry-run)
New-Item -ItemType Directory -Force -Path "backups" | Out-Null
$BackupFile = "backups\pre-release-v$TargetVersion-$Timestamp.sql"
Write-Host "[1/6] Pre-deploy backup -> $BackupFile"
$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump -and (Test-Path "C:\Users\Vedant\pgsql\bin\pg_dump.exe")) {
  $pgDump = "C:\Users\Vedant\pgsql\bin\pg_dump.exe"
}
if ($pgDump) {
  try {
    $env:PGPASSWORD = if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { "postgres" }
    $dbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { "postgres" }
    $dbName = if ($env:DB_NAME) { $env:DB_NAME } else { "futane_agro" }
    & $pgDump -h 127.0.0.1 -U $dbUser -d $dbName -f $BackupFile 2>$null
    if ($LASTEXITCODE -ne 0 -and -not $DryRun) { throw "pg_dump exited with $LASTEXITCODE" }
  } catch {
    if (-not $DryRun) { throw "Pre-deploy backup FAILED: $_" }
    Write-Host "[DRY-RUN] pg_dump skipped/offline; continuing dry run." -ForegroundColor Yellow
  }
} elseif (-not $DryRun) {
  throw "pg_dump not found; refusing release without pre-deploy backup."
}

# 3. Backend Tests & Build
Write-Host "[2/6] Backend tests & JAR package (max 512MB Maven heap)"
Push-Location backend
try {
  $mvnCmd = if (Test-Path ".\mvnw.cmd") { ".\mvnw.cmd" } else { "mvn" }
  if (-not $SkipTests) {
    & $mvnCmd test -B
    if ($LASTEXITCODE -ne 0) { throw "Backend tests failed" }
  }
  & $mvnCmd clean package -DskipTests -B "-Dbuild.dir=target-release"
  if ($LASTEXITCODE -ne 0) { throw "Backend package failed" }
} finally {
  Pop-Location
}

# 4. Frontend Lint & UAT/Prod Build
Write-Host "[3/6] Frontend design-system lint & production build"
Push-Location frontend
try {
  npm run lint:design-system
  if ($LASTEXITCODE -ne 0) { throw "Design-system lint failed" }
  npm run build:uat
  if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }
} finally {
  Pop-Location
}

# 5. Stage Artifacts & Checksums
Write-Host "[4/6] Staging release artifacts -> $ReleaseDir"
New-Item -ItemType Directory -Force -Path $ReleaseDir | Out-Null
$JarSrc = "backend\target-release\futane-agro-app-$TargetVersion.jar"
if (-not (Test-Path $JarSrc)) { $JarSrc = (Get-ChildItem backend\target-release\futane-agro-app-*.jar | Select-Object -First 1).FullName }
Copy-Item $JarSrc (Join-Path $ReleaseDir "futane-agro-app-$TargetVersion.jar") -Force
Remove-Item -Recurse -Force "backend\target-release" -ErrorAction SilentlyContinue
Compress-Archive -Path "frontend\dist\frontend\browser\*" -DestinationPath (Join-Path $ReleaseDir "frontend-dist-$TargetVersion.zip") -Force
Get-ChildItem $ReleaseDir -File | Where-Object { $_.Name -ne "SHA256SUMS.txt" } | Get-FileHash -Algorithm SHA256 | Out-File (Join-Path $ReleaseDir "SHA256SUMS.txt")

# 6. Tag & Changelog
Write-Host "[5/6] Generating CHANGELOG.md"
node scripts\generate-changelog.mjs
if (-not $DryRun) {
  git tag -a "v$TargetVersion" -m "Release v$TargetVersion"
} else {
  Write-Host "[DRY-RUN] Would create git tag v$TargetVersion" -ForegroundColor Yellow
}

Write-Host "[6/6] Release v$TargetVersion artifacts ready!" -ForegroundColor Green
Write-Host "Deploy order: 1) Backup ($BackupFile) -> 2) Liquibase migrate -> 3) Backend rolling restart -> 4) node scripts\smoke-test.mjs -> 5) Frontend deploy -> 6) node scripts\smoke-test.mjs"
Write-Host "Rollback command (backend): java -Xms256m -Xmx512m -jar releases\v<PREV_VERSION>\futane-agro-app-<PREV_VERSION>.jar --spring.profiles.active=lite"
Write-Host "Rollback command (DB):      psql -h 127.0.0.1 -U postgres -d futane_agro -f $BackupFile"
