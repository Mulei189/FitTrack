@echo off
echo 🗑️  Clearing FitTrack Database...
echo.
cd /d "%~dp0"
node clearDatabase.js
echo.
echo ✅ Database clearing complete!
echo.
echo 📝 Next steps:
echo 1. Restart your backend server
echo 2. Create a new admin account
echo 3. Add members, trainers, and payments
echo 4. Test the enhanced payment system
echo.
pause
