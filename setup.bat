@echo off
echo ===============================================
echo YouTube Audio Downloader - Setup
echo ===============================================
echo.

echo Installing server dependencies...
cd server
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
cd ..

echo.
echo ===============================================
echo Setup complete!
echo.
echo To start the app, run: start.bat
echo Or manually: cd server && npm run dev
echo ===============================================
pause
