@echo off
chcp 65001 >nul
title Vrau - instalar o Trail
cd /d "%~dp0"
where npm >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e tente de novo. & pause & exit /b 1)
where trail >nul 2>nul
if errorlevel 1 (
  echo Instalando o Trail, so na primeira vez...
  call npm install -g @trailhq/trail-code || (echo Falha ao instalar. O motivo esta na mensagem acima. & pause & exit /b 1)
)
rem Desliga o envio de estatisticas de uso
call trail telemetry disable
rem Liga o Trail so nesta pasta, sem mexer nos seus outros projetos
call trail init --team --no-agents --no-global
if errorlevel 1 (echo O Trail nao terminou. O motivo esta na mensagem acima. & pause & exit /b 1)
echo.
echo Pronto. Abra o Claude Code nesta pasta: o Trail comeca sozinho.
pause
