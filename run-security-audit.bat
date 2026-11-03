@echo off
setlocal
echo ======================================================================
echo  FUTANE AGRO ERP - ZERO-TRUST PRODUCTION SECURITY SUITE RUNNER
echo ======================================================================
echo.

node scripts/testing/security_audit_verification_suite.mjs
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Security Audit failed with violations!
    exit /b %errorlevel%
)

echo.
echo [SUCCESS] All 15 Production Security Guardrails verified cleanly.
endlocal

