@echo off
title Remove Old C: Project Copy Safely
echo Removing old copy: C:\Users\Vedant\.gemini\antigravity-ide\scratch\futane-agro-app
echo Make sure you have CLOSED the old C: Antigravity IDE window first!
pause
rmdir /s /q "C:\Users\Vedant\.gemini\antigravity-ide\scratch\futane-agro-app"
if exist "C:\Users\Vedant\.gemini\antigravity-ide\scratch\futane-agro-app" (
    echo [WARN] Some files were still locked by an open app. Close all IDE/Node/Java windows and run again.
) else (
    echo [DONE] Old C: copy removed completely!
)
pause
