@echo off
echo 🔍 Checking FitTrack Email Configuration...
echo.
cd /d "%~dp0"
node checkEmailConfig.js
echo.
echo 📧 If emails aren't working, check the output above for configuration issues.
echo.
pause
