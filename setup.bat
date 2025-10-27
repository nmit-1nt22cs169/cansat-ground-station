@echo off
echo Installing Ground Station Dependencies...

echo.
echo Setting up Python virtual environment...
python -m venv venv
call venv\Scripts\activate.bat

echo.
echo Installing Python dependencies...
pip install -r requirements.txt

echo.
echo Setting up React frontend...
cd frontend
npm install
cd ..

echo.
echo Setup complete!
echo.
echo To start the Ground Station:
echo 1. Backend: python backend/app.py
echo 2. Frontend: cd frontend && npm start
echo 3. Simulator (optional): python backend/telemetry_simulator.py
echo.
pause
