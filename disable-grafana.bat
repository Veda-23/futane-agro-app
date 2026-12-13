@echo off
cd /d "%~dp0"
echo Disabling Grafana Windows Service to free 500MB+ RAM...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -Command \"Stop-Service -Name Grafana -Force -ErrorAction SilentlyContinue; Set-Service -Name Grafana -StartupType Disabled -ErrorAction SilentlyContinue; Get-Process -Name *grafana* -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Write-Host \"\"Grafana service stopped and disabled! Freed ~500MB RAM.\"\" -ForegroundColor Green; Start-Sleep 3\"'"

