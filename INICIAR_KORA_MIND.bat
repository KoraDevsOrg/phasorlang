@echo off
title Kora-Mind Vivo — Asistente Local (Sin GPU)
cd /d "%~dp0"
echo ========================================================================
echo   KORA-MIND VIVO — INICIANDO CEREBRO LOCAL + INTERFAZ WEB
echo ========================================================================
if not exist "ai\bin\llama-server.exe" (
  echo [1/2] Descargando motor portable llama-server y modelo Qwen2.5-1.5B...
  node ai\setup_local_llm.js
)
echo [2/2] Abriendo Kora-Mind en tu navegador en http://localhost:8765 ...
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:8765"
node ai\kora_server.js
pause
