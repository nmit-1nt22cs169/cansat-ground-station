@echo off
title CanSat Ground Station

echo ===============================================
echo           CanSat Ground Station
echo ===============================================
echo.

:menu
echo Please select an option:
echo 1. Start Backend Server
echo 2. Start Frontend (React)
echo 3. Start Telemetry Simulator
echo 4. Start Complete Ground Station
echo 5. Install Dependencies
echo 6. Exit
echo.
set /p choice="Enter your choice (1-6): "

if "%choice%"=="1" goto backend
if "%choice%"=="2" goto frontend
if "%choice%"=="3" goto simulator
if "%choice%"=="4" goto fullstack
if "%choice%"=="5" goto install
if "%choice%"=="6" goto exit

echo Invalid choice. Please try again.
echo.
goto menu

:backend
echo.
echo Starting Backend Server...
call venv\Scripts\activate.bat
python backend/app.py
pause
goto menu

:frontend
echo.
echo Starting Frontend...
cd frontend
start cmd /k "npm start"
cd ..
echo Frontend started in new window
pause
goto menu

:simulator
echo.
echo Starting Telemetry Simulator...
call venv\Scripts\activate.bat
python backend/telemetry_simulator.py --port COM3 --format json
pause
goto menu

:fullstack
echo.
echo Starting Complete Ground Station...
echo Starting Backend...
call venv\Scripts\activate.bat
start cmd /k "python backend/app.py"
timeout /t 3 /nobreak >nul
echo Starting Frontend...
cd frontend
start cmd /k "npm start"
cd ..
echo.
echo Ground Station is starting up...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
pause
goto menu

:install
echo.
echo Installing Dependencies...
call setup.bat
pause
goto menu

:exit
echo.
echo Thank you for using CanSat Ground Station!
pause
exit
