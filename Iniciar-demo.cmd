@echo off
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
 echo Instala Node.js 22.12 o superior y volve a abrir este archivo.
 pause
 exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
 call npm ci
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
call npm run demo -- --open
pause
