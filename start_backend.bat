@echo off
REM Force code page to UTF-8 for proper Chinese output
chcp 65001 >nul

REM Switch to backend directory (relative to this script)
cd /d "%~dp0backend"

REM Check virtual environment
if not exist "venv\Scripts\python.exe" goto NOVENV

REM Activate virtual environment
call "venv\Scripts\activate.bat"

echo [INFO] Upgrading pip...
python -m pip install --upgrade pip -q
if errorlevel 1 (
    echo [WARNING] Failed to upgrade pip, continuing anyway...
)

echo [INFO] Installing dependencies...
python -m pip install -r requirements.txt -q
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies.
    pause
    exit /b 1
)

echo.
echo [INFO] Starting backend server...
echo Backend will be available at: http://localhost:8000
echo API docs will be available at: http://localhost:8000/docs
echo.
echo Press Ctrl+C to stop the server
echo.

REM Only watch app directory to avoid reload loops
set "RELOAD_DIR=%CD%\app"
python -m uvicorn app.main:app ^
  --reload ^
  --host 0.0.0.0 ^
  --port 8000 ^
  --reload-dir "%RELOAD_DIR%" ^
  --reload-exclude "*.pyc" ^
  --reload-exclude "__pycache__" ^
  --reload-exclude "*.pyo" ^
  --reload-exclude "*.log" ^
  --reload-exclude "*.db" ^
  --reload-exclude "*.sqlite" ^
  --reload-exclude "*.sqlite3" ^
  --reload-exclude "*.tmp" ^
  --reload-exclude "*.swp" ^
  --reload-exclude "*.swo" ^
  --reload-exclude "*.bak" ^
  --reload-exclude "*.backup" ^
  --reload-exclude "*.parquet" ^
  --reload-exclude "*.xlsx" ^
  --reload-exclude "*.xls" ^
  --reload-exclude "*.csv" ^
  --log-level info ^
  --no-access-log

if errorlevel 1 (
    echo.
    echo [ERROR] Backend server failed to start.
    pause
    exit /b 1
)

pause
goto :EOF

:NOVENV
echo [ERROR] Virtual environment not found at venv\Scripts\python.exe
echo Please run: python -m venv venv   in the backend directory first.
pause
exit /b 1


