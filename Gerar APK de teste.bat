@echo off
chcp 65001 >nul
title Vrau - gerar APK de teste
cd /d "%~dp0app"
where node >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e tente de novo. & pause & exit /b 1)
if not exist .env (copy .env.example .env >nul & echo Preencha o arquivo que abriu, salve, feche e rode este atalho de novo. & start "" notepad .env & pause & exit /b 0)
node ferramentas\gerar-apk.mjs
pause
