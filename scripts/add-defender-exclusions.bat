@echo off
title Futane Agro - Add Windows Defender Dev Exclusions (Run as Admin)
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -ExecutionPolicy Bypass -Command \"Add-MpPreference -ExclusionPath ''c:\Users\Vedant\.gemini\antigravity-ide\scratch\futane-agro-app'',''C:\Users\Vedant\pgsql\data'',''C:\Users\Vedant\.m2''; Write-Host ''Defender exclusions added successfully!'' -ForegroundColor Green; Start-Sleep -Seconds 3\"'"
