@echo off
echo ========================================================
echo   Audit Intelligence v2 - Development Launcher
echo ========================================================
echo.

:: 1. Start Backend
echo [1/2] Starting Backend Server...
start "Audit Intelligence - Backend (Port 8000)" cmd /k "cd backend && call venv\Scripts\activate && python -m pip install -r requirements.txt && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

:: 2. Start Frontend
echo [2/2] Starting Frontend Server...
echo (First run may take a moment to install dependencies)
start "Audit Intelligence - Frontend (Port 5173)" cmd /k "npm install && npm run dev"

echo.
echo ========================================================
echo   Servers are starting in new windows.
echo   Please wait for them to initialize.
echo.
echo   Frontend Access: http://localhost:5173
echo   Backend API:     http://localhost:8000/docs
echo ========================================================
pause
