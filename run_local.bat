@echo off
title RAILCONNECT Local Server Launcher
echo ==========================================================
echo   RAILCONNECT - Railway Reservation System Launcher
echo ==========================================================
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File "%~dp0run_local.ps1"
pause
