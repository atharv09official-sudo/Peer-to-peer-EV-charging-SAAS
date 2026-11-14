@echo off
setlocal EnableDelayedExpansion
title ChargeShare - EV Charging Platform (Python + SQLite)

echo =====================================================================
echo    ChargeShare - Peer-to-Peer EV Charging Platform
echo    Python + SQLite3 Automated System Launcher
echo =====================================================================
echo.

cd /d "%~dp0"

echo [1/4] Checking Google Chrome installation...
set "CHROME_BIN="

if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    set "CHROME_BIN=C:\Program Files\Google\Chrome\Application\chrome.exe"
) else if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    set "CHROME_BIN=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
) else if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" (
    set "CHROME_BIN=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
)

if defined CHROME_BIN (
    echo   [OK] Google Chrome detected: "!CHROME_BIN!"
) else (
    echo   [!] Google Chrome not found in standard paths. Fallback to default browser.
    set "CHROME_BIN=chrome"
)
echo.

echo [2/4] Checking Python and Node.js dependencies...

where python >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Python is installed.
) else (
    echo   [!] Error: Python was not found in PATH.
    pause
    exit /b 1
)

where node >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Node.js is installed.
) else (
    echo   [!] Error: Node.js was not found in PATH.
    pause
    exit /b 1
)
echo.

echo [3/4] Launching ChargeShare Services...

:: Initialize SQLite DB
echo   [*] Initializing SQLite Database (chargeshare.db)...
python -c "import backend.main as b; print('      [OK] Database initialized with pre-seeded EV stations.')"

:: 1. Start Python SQLite3 Backend
echo   [*] Starting Python + SQLite Backend API on port 5000...
start "ChargeShare - Backend (Python SQLite3)" cmd /k "cd /d "%~dp0" && python backend/main.py"

:: 2. Start React Frontend
echo   [*] Starting Frontend Web App on port 3000...
start "ChargeShare - Frontend" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

echo.
echo [4/4] Waiting for services to respond...

set /a RETRIES=0
:WAIT_URL_LOOP
ping 127.0.0.1 -n 3 >nul
set /a RETRIES+=1

powershell -NoProfile -Command "$client = New-Object System.Net.Sockets.TcpClient; try { $client.Connect('127.0.0.1', 3000); exit 0 } catch { exit 1 } finally { $client.Close() }" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Frontend is online and responding!
    goto OPEN_CHROME
)

if !RETRIES! GEQ 12 (
    echo   [!] Proceeding to open Chrome...
    goto OPEN_CHROME
)

echo       ... waiting for port 3000 (!RETRIES!/12)
goto WAIT_URL_LOOP

:OPEN_CHROME
echo.
echo =====================================================================
echo  ChargeShare is ready! Launching Google Chrome...
echo =====================================================================
echo.
echo  - Frontend Web App:     http://localhost:3000
echo  - Backend API (SQLite): http://localhost:5000/api/v1/health
echo  - API Docs (Swagger):   http://localhost:5000/docs
echo  - Database:             backend\chargeshare.db (SQLite3)
echo.
echo  Demo Driver Account:
echo    Email:    driver@chargeshare.com
echo    Password: password123
echo.
echo  Demo Host Account:
echo    Email:    host@chargeshare.com
echo    Password: password123
echo =====================================================================
echo.

if defined CHROME_BIN (
    if "!CHROME_BIN!"=="chrome" (
        start chrome "http://localhost:3000" || start "http://localhost:3000"
    ) else (
        start "" "!CHROME_BIN!" "http://localhost:3000"
    )
) else (
    start "http://localhost:3000"
)

echo [OK] Google Chrome opened to http://localhost:3000
echo.
echo Tip: To stop services, run 'stop.bat' or close the terminal windows.
echo.
pause
