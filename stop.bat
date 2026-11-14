@echo off
title ChargeShare — Stop All Services

echo =====================================================================
echo    🛑 Stopping ChargeShare Platform Services
echo =====================================================================
echo.

cd /d "%~dp0"

where docker >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    docker info >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo [*] Shutting down Docker Compose containers...
        docker compose down
        echo [✓] All containers stopped.
        echo.
    )
)

echo [*] Terminating any remaining local background node/python dev processes...
taskkill /F /FI "WINDOWTITLE eq ChargeShare*" >nul 2>&1

echo.
echo [✓] ChargeShare services stopped successfully.
pause
