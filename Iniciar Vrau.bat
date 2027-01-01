@echo off
chcp 65001 >nul
title Vrau - teste local
cd /d "%~dp0servidor-local"
where node >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e tente de novo. & pause & exit /b 1)
if not exist node_modules\@electric-sql\pglite (echo Instalando, so na primeira vez... & call npm install --no-audit --no-fund || (echo Falha ao instalar. Confira a internet. & pause & exit /b 1))
node servidor.mjs --abrir %*
pause
