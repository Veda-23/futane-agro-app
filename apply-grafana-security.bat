@echo off
title Futane Agro ERP - Harden Grafana Login Security
cls
echo =================================================================
echo   FUTANE AGRO ERP — GRAFANA ENTERPRISE SECURITY ENFORCER
echo =================================================================
echo.
echo Requesting administrator privileges to install custom.ini and
echo apply hardened login policies to the Grafana service...
echo.

powershell -Command "Start-Process powershell -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File \"%~dp0scripts\monitoring\apply-grafana-security.ps1\"' -Verb RunAs"

echo.
echo Process dispatched with elevated credentials.
timeout /t 5 >nul
exit /b 0
