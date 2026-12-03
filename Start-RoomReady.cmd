@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo RoomReady requires Node.js 24. Install it from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node --env-file-if-exists=.env server.js
if errorlevel 1 pause
