@echo off
chcp 65001 >nul
title تفعيل منفذ الشبكة المحلية (8080) لتطبيق مخازن فرصة

net session >nul 2>&1
if errorlevel 1 (
  echo.
  echo [تنبيه] اضغط بزر الفأرة الأيمن على هذا الملف واختر:
  echo   "Run as administrator" / "تشغيل كمسؤول"
  echo.
  pause
  exit /b 1
)

netsh advfirewall firewall delete rule name="Fursa Warehouse LAN 8080" >nul 2>&1
netsh advfirewall firewall add rule name="Fursa Warehouse LAN 8080" dir=in action=allow protocol=TCP localport=8080 profile=private,domain

echo.
echo [تم] تم فتح المنفذ 8080 على الشبكة المحلية بنجاح!
echo الآن يمكن لجميع جوالات الموظفين على نفس الواي فاي الاتصال بهذا الكمبيوتر.
echo.
pause
