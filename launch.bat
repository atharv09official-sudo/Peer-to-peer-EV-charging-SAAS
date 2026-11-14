@echo off
setlocal enabledelayedexpansion
title ChargeShare — EV Charging Platform Launcher

echo =====================================================================
echo    ⚡ ChargeShare — Peer-to-Peer EV Charging Platform
echo =====================================================================
echo.

:: Change directory to current script directory
cd /d "%~dp0"

:: Check if docker is installed
where docker >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [!] Docker was not found in your PATH.
    goto LOCAL_MODE
)

:: Check if Docker daemon is running
docker info >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [*] Docker Desktop daemon is not currently active.
    echo [*] Attempting to launch Docker Desktop...
    
    set "DOCKER_EXE=%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
    if exist "!DOCKER_EXE!" (
        start "" "!DOCKER_EXE!"
    ) else if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
        start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    )

    echo [*] Waiting for Docker engine to become ready (this may take 20-30 seconds)...
    set /a RETRIES=0
    :WAIT_DOCKER
    timeout /t 3 /nobreak >nul
    docker info >nul 2>&1
    if %ERRORLEVEL% EQU 0 goto DOCKER_READY
    set /a RETRIES+=1
    if !RETRIES! GEQ 15 (
        echo [!] Docker took too long to start.
        echo.
        echo Would you like to run locally instead?
        choice /c YN /m "Press Y for Local mode, N to exit"
        if errorlevel 2 exit /b
        goto LOCAL_MODE
    )
    echo    ... still waiting for Docker daemon (!RETRIES!/15)
    goto WAIT_DOCKER
)

:DOCKER_READY
echo.
echo [✓] Docker daemon is ready!
echo [*] Launching all services with Docker Compose...
echo.

docker compose up --build -d

if %ERRORLEVEL% NEQ 0 (
    echo [!] Failed to start containers via Docker Compose.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo =====================================================================
echo  🚀 All ChargeShare services are up and running!
echo =====================================================================
echo  - Frontend Web App:     http://localhost:3000
echo  - Backend API:          http://localhost:5000/api/v1/health
echo  - Data Service (Docs):  http://localhost:8000/docs
echo  - Mosquitto MQTT:       mqtt://localhost:1883
echo  - MongoDB Database:     mongodb://localhost:27017
echo  - Redis Cache:          redis://localhost:6379
echo =====================================================================
echo.
echo [*] Opening Frontend in your default browser in 3 seconds...
timeout /t 3 >nul
start http://localhost:3000

echo.
echo Tip: To stop all services at any time, run 'stop.bat' or 'docker compose down'.
echo.
pause
exit /b 0

:LOCAL_MODE
echo.
echo =====================================================================
echo  💻 Starting Services in Local Mode (Separate Windows)
echo =====================================================================
echo.

:: 1. Backend
echo [*] Starting Backend API on port 5000...
start "ChargeShare - Backend" cmd /k "cd /d "%~dp0backend" && if not exist node_modules (echo Installing backend packages... && npm install) && npm run dev"

:: 2. Frontend
echo [*] Starting Frontend on port 3000...
start "ChargeShare - Frontend" cmd /k "cd /d "%~dp0frontend" && if not exist node_modules (echo Installing frontend packages... && npm install) && npm run dev"

:: 3. Data Service
echo [*] Starting Data Service on port 8000...
start "ChargeShare - Data Service" cmd /k "cd /d "%~dp0data-service" && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo.
echo [*] Opening Frontend in your default browser in 5 seconds...
timeout /t 5 >nul
start http://localhost:3000

echo.
echo [✓] All local processes dispatched.
pause
