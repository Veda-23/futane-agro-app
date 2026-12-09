@echo off
setlocal enabledelayedexpansion
title Futane Agro ERP - Ultra-Light Local Launcher (8GB RAM Mode)
cd /d "%~dp0"

echo ========================================================================
echo   FUTANE AGRO ERP - ULTRA-LIGHT LOCAL LAUNCHER (8GB RAM OPTIMIZED)
echo ========================================================================
echo.

:: 1. Clean stale Angular cache, Playwright artifacts, and temp logs
echo [1/5] Clearing stale caches and temp files...
if exist "frontend\.angular\cache" rmdir /s /q "frontend\.angular\cache" 2>nul
if exist "frontend\playwright-report" rmdir /s /q "frontend\playwright-report" 2>nul
if exist "frontend\test-results" rmdir /s /q "frontend\test-results" 2>nul
if exist "logs\*.log" del /q "logs\*.log" 2>nul

:: 2. Ensure PostgreSQL is running on port 5432
echo [2/5] Checking local PostgreSQL (port 5432)...
netstat -ano | findstr ":5432 " | findstr "LISTENING" >nul
if errorlevel 1 (
    if exist "C:\Users\Vedant\pgsql\bin\pg_ctl.exe" (
        echo Starting PostgreSQL 16...
        "C:\Users\Vedant\pgsql\bin\pg_ctl.exe" -D "C:\Users\Vedant\pgsql\data" -l "C:\Users\Vedant\pgsql\logfile" start
    ) else (
        echo [WARN] pg_ctl.exe not found at C:\Users\Vedant\pgsql\bin\pg_ctl.exe. Ensure PostgreSQL is running.
    )
) else (
    echo PostgreSQL is already listening on 5432.
)

:: 3. Build frontend dist only if missing (keeps RAM under 1536MB)
echo [3/5] Checking pre-built frontend bundle...
if not exist "frontend\dist\frontend\browser\index.html" (
    echo Dist bundle missing. Building once with 1536MB heap cap...
    set NODE_OPTIONS=--max-old-space-size=1536
    call npm --prefix frontend run build
    if errorlevel 1 (
        echo [ERROR] Frontend build failed.
        pause
        exit /b 1
    )
) else (
    echo Found existing frontend bundle. Skipping heavy ng build.
)

:: 4. Start Spring Boot Backend (lite profile, G1GC, 512MB max heap)
echo [4/5] Starting Spring Boot Backend (port 8081, lite profile)...
netstat -ano | findstr ":8081 " | findstr "LISTENING" >nul
if errorlevel 1 (
    start "Futane Backend (8081)" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-backend.ps1"
) else (
    echo Backend is already listening on 8081.
)

:: 5. Start Ultra-Light Node Frontend Server (~40MB RAM, capped at 128MB)
echo [5/5] Starting Lightweight Frontend Server (port 4300)...
netstat -ano | findstr ":4300 " | findstr "LISTENING" >nul
if errorlevel 1 (
    start "Futane Frontend (4300)" /min node --max-old-space-size=128 "%~dp0scripts\lightweight-server.js" 4300
) else (
    echo Frontend server is already listening on 4300.
)

echo.
echo [6/6] Launching Hardware-Accelerated Browser (4GB GPU Offload, Low-RAM Mode)...
set "GPU_FLAGS=--ignore-gpu-blocklist --enable-gpu-rasterization --enable-zero-copy --enable-accelerated-2d-canvas --enable-oop-rasterization --use-angle=d3d11 --disable-software-rasterizer --app=http://localhost:4300"
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" %GPU_FLAGS%
) else if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" %GPU_FLAGS%
) else (
    start http://localhost:4300
)

echo.
echo ========================================================================
echo   READY! Open: http://localhost:4300 (GPU Rasterization + Zero-Copy)
echo   Tip: Run "npm --prefix frontend run build" only after editing UI code.
echo ========================================================================
endlocal
