@echo off
title Bubble Analyzer
echo.
echo   Bubble Analyzer v2.0
echo   ---------------------
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo   ERROR: Node.js no esta instalado.
  echo   Descargalo en: https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo   Instalando dependencias por primera vez...
  call npm install
  echo.
)

echo   Iniciando Bubble Analyzer...
echo.
call npx electron .
