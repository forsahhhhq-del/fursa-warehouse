@echo off
title Fursa Warehouse - Local LAN Server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js is not installed on this PC.
  echo Please install Node.js LTS from https://nodejs.org then run again.
  echo.
  pause
  exit /b 1
)

echo.
echo Starting Fursa Warehouse Local LAN Server...
echo Please wait while latest cloud data downloads...
echo.
start "" "http://localhost:8080"
node "%~dp0server.js"
pause
