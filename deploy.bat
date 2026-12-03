@echo off
setlocal
set /p MSG="Enter update message (or press Enter for auto message): "
powershell -ExecutionPolicy Bypass -File "%~dp0deploy.ps1" -Message "%MSG%"
pause
