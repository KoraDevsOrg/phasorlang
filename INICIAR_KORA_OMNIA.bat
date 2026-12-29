@echo off
title Kora-Omnia — Agente Multimodal Soberano (Camara + Microfono + Auto-Dev)
echo ========================================================================
echo   KORA-OMNIA: Agente Multimodal Local (SharedArrayBuffer 4-Hilos + Auto-Dev)
echo   Abriendo http://localhost:8768 ... (Cierra esta ventana para detener)
echo ========================================================================
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" http://localhost:8768
) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" http://localhost:8768
) else (
  start "" http://localhost:8768
)
node "%~dp0ai\omnia_server.js"
pause
