@echo off
setlocal EnableDelayedExpansion
title ChargeShare System Launcher

echo =====================================================================
echo    ChargeShare - Peer-to-Peer EV Charging Platform
echo    All-in-One Automated Launcher and Dependency Checker
echo =====================================================================
echo.

cd /d "%~dp0"

:: -----------------------------------------------------------------------
:: [1/5] CHECK GOOGLE CHROME BROWSER
:: -----------------------------------------------------------------------
echo [1/5] Checking Google Chrome installation...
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

:: -----------------------------------------------------------------------
:: [2/5] CHECK SYSTEM DEPENDENCIES (Node, npm, Python, Docker)
:: -----------------------------------------------------------------------
echo [2/5] Checking system dependencies...

where node >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Node.js is installed.
) else (
    echo   [!] Warning: Node.js was not found in PATH.
)

where python >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Python is installed.
) else (
    echo   [!] Warning: Python was not found in PATH.
)

set "HAS_DOCKER=0"
where docker >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Docker CLI is installed.
    set "HAS_DOCKER=1"
) else (
    echo   [!] Docker CLI was not found in PATH.
)
echo.

:: -----------------------------------------------------------------------
:: [3/5] VERIFY CONFIGURATION & ENVIRONMENT FILES
:: -----------------------------------------------------------------------
echo [3/5] Verifying environment and config files...

if not exist "backend\.env" (
    if exist "backend\.env.example" (
        copy /y "backend\.env.example" "backend\.env" >nul
        echo   [+] Created backend\.env
    )
) else (
    echo   [OK] backend\.env found.
)

if not exist "frontend\.env" (
    (
        echo VITE_API_URL=http://localhost:5000/api/v1
        echo VITE_SOCKET_URL=http://localhost:5000
    ) > "frontend\.env"
    echo   [+] Created frontend\.env
) else (
    echo   [OK] frontend\.env found.
)

if not exist "data-service\.env" (
    if exist "data-service\.env.example" (
        copy /y "data-service\.env.example" "data-service\.env" >nul
        echo   [+] Created data-service\.env
    )
) else (
    echo   [OK] data-service\.env found.
)

if not exist "docker\mosquitto\mosquitto.conf" (
    if not exist "docker\mosquitto" mkdir "docker\mosquitto"
    (
        echo listener 1883
        echo allow_anonymous true
        echo persistence true
        echo persistence_location /mosquitto/data/
        echo log_dest file /mosquitto/log/mosquitto.log
        echo log_dest stdout
    ) > "docker\mosquitto\mosquitto.conf"
    echo   [+] Created docker\mosquitto\mosquitto.conf
) else (
    echo   [OK] Mosquitto config found.
)
echo.

:: -----------------------------------------------------------------------
:: [4/5] CHECK DOCKER DAEMON OR LOCAL RUNTIMES
:: -----------------------------------------------------------------------
echo [4/5] Checking container engine and service orchestrator...

if "!HAS_DOCKER!"=="1" (
    docker info >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        echo   [*] Docker Desktop is not currently active.
        echo   [*] Attempting to launch Docker Desktop in the background...

        set "DOCKER_APP=%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
        if exist "!DOCKER_APP!" (
            start "" "!DOCKER_APP!"
        ) else if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
            start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        )

        echo   [*] Waiting for Docker engine to become ready...
        set /a DOCKER_WAIT=0
        :CHECK_DOCKER_LOOP
        ping 127.0.0.1 -n 3 >nul
        docker info >nul 2>&1
        if %ERRORLEVEL% EQU 0 goto DOCKER_ACTIVE
        set /a DOCKER_WAIT+=1
        if !DOCKER_WAIT! GEQ 12 (
            echo   [!] Docker engine took too long to respond.
            echo   [*] Switching to Local Dev Mode...
            goto LAUNCH_LOCAL
        )
        echo       ... waiting for Docker daemon (!DOCKER_WAIT!/12)
        goto CHECK_DOCKER_LOOP
    )
    
    :DOCKER_ACTIVE
    echo   [OK] Docker daemon is running and ready.
    goto LAUNCH_DOCKER
) else (
    goto LAUNCH_LOCAL
)

:: -----------------------------------------------------------------------
:: LAUNCH VIA DOCKER COMPOSE
:: -----------------------------------------------------------------------
:LAUNCH_DOCKER
echo.
echo =====================================================================
echo  Starting All Services with Docker Compose...
echo =====================================================================
echo.

docker compose up --build -d

if %ERRORLEVEL% NEQ 0 (
    echo [!] Docker compose exited with an error. Attempting local mode fallback...
    goto LAUNCH_LOCAL
)
goto WAIT_AND_OPEN_CHROME

:: -----------------------------------------------------------------------
:: LAUNCH LOCALLY IN SEPARATE TERMINALS
:: -----------------------------------------------------------------------
:LAUNCH_LOCAL
echo.
echo =====================================================================
echo  Starting Services Locally in Separate Windows...
echo =====================================================================
echo.

if not exist "backend\node_modules" (
    echo [*] Installing Backend dependencies...
    cd backend && call npm.cmd install && cd ..
)

if not exist "frontend\node_modules" (
    echo [*] Installing Frontend dependencies...
    cd frontend && call npm.cmd install && cd ..
)

echo [*] Spawning Backend API on port 5000...
start "ChargeShare - Backend API" cmd /k "cd /d "%~dp0backend" && npm.cmd run dev"

echo [*] Spawning Data Service on port 8000...
start "ChargeShare - Data Service" cmd /k "cd /d "%~dp0data-service" && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [*] Spawning Frontend on port 3000...
start "ChargeShare - Frontend" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

goto WAIT_AND_OPEN_CHROME

:: -----------------------------------------------------------------------
:: [5/5] HEALTH CHECK & CHROME BROWSER LAUNCH
:: -----------------------------------------------------------------------
:WAIT_AND_OPEN_CHROME
echo.
echo [5/5] Waiting for Frontend service to respond at http://localhost:3000...

set /a RETRIES=0
:WAIT_URL_LOOP
ping 127.0.0.1 -n 3 >nul
set /a RETRIES+=1

powershell -NoProfile -Command "$client = New-Object System.Net.Sockets.TcpClient; try { $client.Connect('127.0.0.1', 3000); exit 0 } catch { exit 1 } finally { $client.Close() }" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Frontend is online and responding!
    goto OPEN_CHROME
)

if !RETRIES! GEQ 15 (
    echo   [!] Proceeding to open Chrome...
    goto OPEN_CHROME
)

echo       ... waiting for port 3000 (!RETRIES!/15)
goto WAIT_URL_LOOP

:OPEN_CHROME
echo.
echo =====================================================================
echo  ChargeShare is ready! Launching Google Chrome...
echo =====================================================================
echo.
echo  - Frontend Web App:     http://localhost:3000
echo  - Backend API:          http://localhost:5000/api/v1/health
echo  - Data Service (Docs):  http://localhost:8000/docs
echo  - Mosquitto MQTT:       mqtt://localhost:1883
echo  - MongoDB:              mongodb://localhost:27017
echo  - Redis:                redis://localhost:6379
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
echo Tip: To stop all services at any time, run 'stop.bat' or 'docker compose down'.
echo.
pause
