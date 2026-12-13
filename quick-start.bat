@echo off
setlocal enabledelayedexpansion
title Futane Agro ERP - Automated 1-Click Launch Engine (Lite Profile)
cls
echo =================================================================
echo   FUTANE AGRO ERP — LITE MODE SETUP & LAUNCH ENGINE
echo =================================================================
echo   Checking environment configuration...
echo.

:: 0. Load or initialize .env (never hardcode secrets in scripts)
if not exist ".env" (
    echo [INIT] .env not found. Generating local .env from .env.example...
    copy /Y ".env.example" ".env" >nul
    powershell -NoProfile -Command "$c = Get-Content '.env' -Raw; $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); function rand($n){ $b = New-Object byte[] $n; $rng.GetBytes($b); [Convert]::ToBase64String($b) -replace '[+/=]','A' }; $c = $c -replace 'REPLACE_WITH_MIN_64_CHAR_RANDOM_JWT_SECRET', (rand 48); $c = $c -replace 'REPLACE_WITH_32_CHAR_AES256_KEY', (rand 24).Substring(0,32); Set-Content '.env' $c -NoNewline"
    echo [WARN] Please review .env and set DB_PASSWORD before first production use.
)

for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    set "line=%%A"
    if not "!line!"=="" if not "!line:~0,1!"=="#" (
        set "%%A=%%B"
    )
)

if "!SPRING_PROFILES_ACTIVE!"=="" set SPRING_PROFILES_ACTIVE=lite

:: 1. Check Docker Desktop first
docker --version >nul 2>&1
if %errorlevel% equ 0 (
    echo [FOUND] Docker Desktop detected.
    echo.
    echo Choose your launch method:
    echo   [1] Full Docker Launch (UAT Compose)
    echo   [2] Native Local Machine Launch (Lite Profile - Low RAM)
    echo.
    set /p LAUNCH_MODE="Select option [1 or 2, default is 2]: "
    if "!LAUNCH_MODE!"=="" set LAUNCH_MODE=2
    if "!LAUNCH_MODE!"=="1" (
        echo.
        echo [LAUNCHING] Starting PostgreSQL 16, Backend, and Frontend in Docker...
        docker compose -f docker-compose.uat.yml up -d
        echo.
        echo [WAITING] Waiting for containers to initialize (15 seconds)...
        timeout /t 15 /nobreak >nul
        start "" /B node scripts\postgres-ui-server.mjs
        echo [READY] Opening browser to http://localhost:4300 and http://localhost:5433
        start http://localhost:4300
        start http://localhost:5433
        echo.
        echo Application is live at http://localhost:4300
        echo Database Studio is live at http://localhost:5433
        pause
        exit /b 0
    )
)

:: 2. Native Mode Checks
echo [NATIVE MODE] Verifying local development stack (Profile: %SPRING_PROFILES_ACTIVE%)...

java -version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Java 17+ is required but not found in PATH.
    pause
    exit /b 1
)
echo [OK] Java detected.

node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js 18+ is required but not found in PATH.
    pause
    exit /b 1
)
echo [OK] Node.js detected.

:: 3. Launch Stack in LITE profile
echo.
echo =================================================================
echo   STARTING FUTANE AGRO ERP LOCALLY (LITE PROFILE)
echo =================================================================

set "BACKEND_JAR="
for %%F in (backend\target\futane-agro-app-*.jar) do (
    echo "%%~nxF" | findstr /I /C:".original" >nul || set "BACKEND_JAR=%%F"
)

if defined BACKEND_JAR (
    echo [1/3] Starting Spring Boot Backend on port 8081 (profile: %SPRING_PROFILES_ACTIVE%)...
    start "Futane Agro - Backend (Port 8081)" /min /belownormal java -XX:+UseSerialGC -XX:MaxMetaspaceSize=160m -Xss256k -XX:+TieredCompilation -XX:TieredStopAtLevel=1 -XX:ReservedCodeCacheSize=64m -Djava.awt.headless=true -Xms128m -Xmx384m -jar "!BACKEND_JAR!" --spring.profiles.active=%SPRING_PROFILES_ACTIVE% --server.port=8081
) else (
    echo [WARN] Backend JAR not found. Building with Maven...
    cd backend
    if exist "mvnw.cmd" (
        call mvnw.cmd clean package -DskipTests
    ) else (
        call mvn clean package -DskipTests
    )
    cd ..
    for %%F in (backend\target\futane-agro-app-*.jar) do (
        echo "%%~nxF" | findstr /I /C:".original" >nul || set "BACKEND_JAR=%%F"
    )
    start "Futane Agro - Backend (Port 8081)" /min /belownormal java -XX:+UseSerialGC -XX:MaxMetaspaceSize=160m -Xss256k -XX:+TieredCompilation -XX:TieredStopAtLevel=1 -XX:ReservedCodeCacheSize=64m -Djava.awt.headless=true -Xms128m -Xmx384m -jar "!BACKEND_JAR!" --spring.profiles.active=%SPRING_PROFILES_ACTIVE% --server.port=8081
)

echo [2/3] Starting Frontend Server on port 4300...
if not exist "frontend\dist" (
    echo [INFO] Building frontend distribution bundle...
    cd frontend
    call npm install --no-audit
    call npm run build:uat
    cd ..
)

start "Futane Agro - Frontend (Port 4300)" /min /belownormal node --max-old-space-size=128 scripts\lightweight-server.js 4300

echo [3/3] Waiting 10 seconds for services to settle...
timeout /t 10 /nobreak >nul

start http://localhost:4300

echo.
echo =================================================================
echo   LAUNCH COMPLETE! (Profile: %SPRING_PROFILES_ACTIVE%)
echo   - Frontend UI:     http://localhost:4300
echo   - Backend API:     http://localhost:8081
echo   - Database Studio: Run open-database-ui.bat if needed (saves RAM)
echo   Note: Check Backend window for one-time initial SUPER_ADMIN password on first install.
echo =================================================================
echo.
pause
