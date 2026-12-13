@echo off
title Futane Agro - Permanent 8GB Laptop Fix (HDD-Safe, Zero SSD Usage)
echo ============================================================================
echo   PERMANENT 8GB LAPTOP FREEZE FIX (HDD-SAFE / DOES NOT USE C: SSD)
echo   1. Keeps Windows pagefile on D: (fixed 8192-12288 MB to avoid fragmentation)
echo   2. Excludes project, PostgreSQL & Maven folders from Windows Defender
echo   3. Stops WSearch & SysMain services that spike HDD to 100%% Disk Usage
echo ============================================================================
echo.
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile -ExecutionPolicy Bypass -Command \"$cs = Get-CimInstance Win32_ComputerSystem; if ($cs.AutomaticManagedPagefile) { Set-CimInstance -InputObject $cs -Property @{AutomaticManagedPagefile=$false} }; Get-CimInstance Win32_PageFileSetting | Remove-CimInstance -ErrorAction SilentlyContinue; New-CimInstance -ClassName Win32_PageFileSetting -Property @{Name=''D:\pagefile.sys''; InitialSize=8192; MaximumSize=12288} | Out-Null; Add-MpPreference -ExclusionPath ''c:\Users\Vedant\.gemini\antigravity-ide\scratch\futane-agro-app'',''D:\futane-agro-app'',''C:\Users\Vedant\pgsql\data'',''C:\Users\Vedant\.m2'' -ErrorAction SilentlyContinue; Stop-Service WSearch -Force -ErrorAction SilentlyContinue; Set-Service WSearch -StartupType Manual -ErrorAction SilentlyContinue; Stop-Service SysMain -Force -ErrorAction SilentlyContinue; Set-Service SysMain -StartupType Manual -ErrorAction SilentlyContinue; Write-Host ''DONE! SSD (C:) untouched. Please REBOOT once for changes to take effect.'' -ForegroundColor Green; Start-Sleep -Seconds 5\"'"
pause
