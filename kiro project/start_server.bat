@echo off
echo ========================================
echo DREAM SACCOS LTD - Server Startup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Python is not installed or not in PATH
    echo Please install Python from https://python.org
    echo.
    echo Trying alternative method...
    echo Opening index.html directly in browser...
    start index.html
    pause
    exit /b 1
)

echo Python found! Starting DREAM SACCOS server...
echo.
echo Server will start at: http://dreamsaccos.com
echo Website: http://dreamsaccos.com/index.html
echo Admin Panel: http://dreamsaccos.com/admin.html
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

python simple_server.py

pause