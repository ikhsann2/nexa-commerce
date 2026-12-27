@echo off
title Nexa Commerce
cd /d "%~dp0"
echo.
echo   NEXA COMMERCE
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js belum terpasang di komputer ini.
  echo   Unduh versi LTS di https://nodejs.org, pasang, lalu klik dua kali berkas ini lagi.
  echo.
  pause
  exit /b 1
)
node "scripts\jalankan.mjs" %*
echo.
echo   Nexa Commerce sudah berhenti.
pause
