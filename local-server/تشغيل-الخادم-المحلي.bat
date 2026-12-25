@echo off
chcp 65001 >nul
title مركز فرصة للتخفيضات - خادم الشبكة المحلية
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [تنبيه] برنامج Node.js غير مثبت على هذا الكمبيوتر.
  echo يرجى تثبيته مرة واحدة فقط (النسخة LTS المجانية) من الرابط التالي:
  echo   https://nodejs.org
  echo ثم أعد تشغيل هذا الملف.
  echo.
  pause
  exit /b 1
)

echo.
echo جاري تشغيل خادم مخازن فرصة على الشبكة المحلية...
echo.
start "" "http://localhost:8080"
node "%~dp0server.js"
pause
