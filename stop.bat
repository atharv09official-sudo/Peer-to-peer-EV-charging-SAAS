@echo off
title ChargeShare - Stop Services

echo =====================================================================
echo    Stopping ChargeShare Platform Services
echo =====================================================================
echo.

echo [*] Terminating ChargeShare processes...
taskkill /F /FI "WINDOWTITLE eq ChargeShare*" >nul 2>&1

echo [OK] ChargeShare services stopped.
pause
