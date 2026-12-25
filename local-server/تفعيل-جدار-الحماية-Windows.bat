@echo off
title Fursa Warehouse - Allow Windows Firewall Port 8080

net session >nul 2>&1
if errorlevel 1 (
  echo.
  echo [!] Right-click this file and select "Run as administrator".
  echo.
  pause
  exit /b 1
)

netsh advfirewall firewall delete rule name="Fursa Warehouse LAN 8080" >nul 2>&1
netsh advfirewall firewall add rule name="Fursa Warehouse LAN 8080" dir=in action=allow protocol=TCP localport=8080 profile=private,domain

echo.
echo [OK] Port 8080 is now open on your local Wi-Fi/LAN network!
echo.
pause
