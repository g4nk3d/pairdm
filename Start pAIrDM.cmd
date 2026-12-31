@echo off
rem Opens the room. It runs only on this computer. Closing the small window named "pAIrDM" closes the room.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missing
node server.mjs --check
if errorlevel 1 goto problem
start "pAIrDM" /min node server.mjs
exit /b 0
:missing
echo pAIrDM needs Node.js. Please get the LTS version from https://nodejs.org, install it, and open this file again.
pause
exit /b 1
:problem
pause
exit /b 1
