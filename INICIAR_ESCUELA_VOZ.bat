@echo off
title Kora-Voz — Escuela de Voz Phasor (.PHV)
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8767"
node ai\voice_studio_server.js
pause
