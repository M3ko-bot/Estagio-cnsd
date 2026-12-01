@echo off
setlocal
title Instalador - Estagio

rem Reabre este script com privilegios de Administrador, se necessario.
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Solicitando privilegios de Administrador...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar.ps1" %*
set "RC=%errorlevel%"

echo.
if "%RC%"=="0" (
    echo Instalacao concluida com sucesso.
) else (
    echo Instalacao terminou com erro ^(codigo %RC%^). Veja as mensagens acima.
)
pause
exit /b %RC%
