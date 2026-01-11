@echo off
echo ===============================================
echo YouTube Audio Downloader
echo ===============================================
echo.
echo Starting server at http://localhost:3001
echo Press Ctrl+C to stop
echo ===============================================
echo.

cd /d "%~dp0server"
call npm run dev
pause
