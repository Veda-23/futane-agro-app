@echo off
title Futane Agro ERP - High Concurrency Load Tester
cls
echo =================================================================
echo   FUTANE AGRO ERP — HIGH CONCURRENCY LOAD TEST ENGINE
echo =================================================================
echo.
echo Running concurrent benchmark (10, 50, and 100 simulated users)
echo Target: http://localhost:8081
echo.

node scripts\node-load-test.js http://localhost:8081

echo.
echo =================================================================
echo Benchmark execution complete.
echo =================================================================
pause
