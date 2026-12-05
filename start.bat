@echo off
setlocal EnableDelayedExpansion
title ChargeShare - EV Charging Platform (Python + SQLite)

echo =====================================================================
echo    ChargeShare - Peer-to-Peer EV Charging Platform
echo    Fast Launcher (Python SQLite3 + Vite React)
echo =====================================================================
echo.

cd /d "%~dp0"

set "CHROME_BIN="
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    set "CHROME_BIN=C:\Program Files\Google\Chrome\Application\chrome.exe"
) else if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    set "CHROME_BIN=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
) else if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" (
    set "CHROME_BIN=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
)

where python >nul 2>&1 || (echo [!] Error: Python not found in PATH. & pause & exit /b 1)
where node >nul 2>&1 || (echo [!] Error: Node.js not found in PATH. & pause & exit /b 1)

echo [*] Starting Python + SQLite Backend API (port 5000)...
start "ChargeShare - Backend (Python SQLite3)" /min cmd /k "cd /d "%~dp0" && python backend/main.py"

echo [*] Starting Vite Frontend Dev Server (port 3000)...
start "ChargeShare - Frontend" /min cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

echo [*] Waiting for local servers to accept connections...
powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(20); while ((Get-Date) -lt $deadline) { $c1 = New-Object System.Net.Sockets.TcpClient; $c2 = New-Object System.Net.Sockets.TcpClient; try { $c1.Connect('127.0.0.1', 3000); $c2.Connect('127.0.0.1', 5000); Write-Host '  [OK] Frontend and Backend are ready!'; exit 0 } catch { Start-Sleep -Milliseconds 250 } finally { $c1.Dispose(); $c2.Dispose() } }; exit 0"

echo.
echo =====================================================================
echo  ChargeShare is ready!
echo  - Frontend Web App:     http://127.0.0.1:3000
echo  - Backend API (SQLite): http://127.0.0.1:5000/api/v1/health
echo  - API Docs (Swagger):   http://127.0.0.1:5000/docs
echo.
echo  Demo Driver: driver@chargeshare.com / password123
echo  Demo Host:   host@chargeshare.com   / password123
echo =====================================================================
echo.

if defined CHROME_BIN (
    start "" "!CHROME_BIN!" "http://127.0.0.1:3000"
) else (
    start "http://127.0.0.1:3000"
)

echo [OK] Browser opened to http://127.0.0.1:3000
echo Tip: Run 'stop.bat' or close the minimized terminal windows to stop.
pause
