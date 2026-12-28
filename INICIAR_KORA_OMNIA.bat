@echo off
title Kora-Omnia — Agente Multimodal Soberano (Camara + Microfono)
echo ========================================================================
echo   KORA-OMNIA: Agente Multimodal Local (Camara -> Ondas, Voz, Codigo, 3D)
echo   Abriendo http://localhost:8768 ... (Cierra esta ventana para detener)
echo ========================================================================
start "" http://localhost:8768
node "%~dp0ai\omnia_server.js"
pause
