@echo off
setlocal
title Futane Agro PostgreSQL Database UI (Port 5436)
echo =================================================================
echo   Futane Agro PostgreSQL Database Studio (Port 5436)
echo =================================================================

:: 1. Ensure PostgreSQL 16 is running on port 5432
powershell -NoProfile -Command ^
  "$t = Test-NetConnection -Port 5432 -ComputerName 127.0.0.1 -WarningAction SilentlyContinue; " ^
  "if ($t.TcpTestSucceeded) { exit 0 } else { exit 1 }"

if %errorlevel% neq 0 (
    echo [INFO] Starting PostgreSQL 16 engine on port 5432...
    start "" "C:\Users\Vedant\pgsql\bin\pg_ctl.exe" -D "C:\Users\Vedant\pgsql\data" -l "C:\Users\Vedant\pgsql\logfile.log" start
    powershell -NoProfile -Command "Start-Sleep -Seconds 2"
) else (
    echo [OK] PostgreSQL 16 engine is active on port 5432.
)

:: 2. Check if Database UI (Port 5436) is already listening
powershell -NoProfile -Command ^
  "$t = Test-NetConnection -Port 5436 -ComputerName 127.0.0.1 -WarningAction SilentlyContinue; " ^
  "if ($t.TcpTestSucceeded) { exit 0 } else { exit 1 }"

if %errorlevel% equ 0 (
    echo [INFO] Database UI server is already active and listening on port 5436.
) else (
    echo [INFO] Starting Database UI server in background...
    start "" /B node scripts\postgres-ui-server.mjs
    powershell -NoProfile -Command "Start-Sleep -Seconds 2"
)

echo [LAUNCHING] Opening http://localhost:5436 in default browser...
start http://localhost:5436
echo [READY] Database UI is live at http://localhost:5436
powershell -NoProfile -Command "Start-Sleep -Seconds 1"
exit /b 0
