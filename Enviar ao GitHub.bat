@echo off
chcp 65001 >nul
title Vrau - enviar ao GitHub
cd /d "%~dp0"
set "REPO=https://github.com/ebj355/vrau.git"

where git >nul 2>nul
if errorlevel 1 goto semgit

rem Aceita esta pasta mesmo que ela tenha vindo de outro Windows. Vale so enquanto esta janela roda.
set "PASTA=%CD:\=/%"
set "GIT_CONFIG_COUNT=1"
set "GIT_CONFIG_KEY_0=safe.directory"
set "GIT_CONFIG_VALUE_0=%PASTA%"

if exist .git goto pronto
echo Preparando a pasta...
git init -q
if errorlevel 1 goto erro
git symbolic-ref HEAD refs/heads/main

:pronto
git config user.name >nul
if errorlevel 1 git config user.name "ebj355"
git config user.email >nul
if errorlevel 1 git config user.email "ebj355@users.noreply.github.com"
git remote get-url origin >nul 2>nul
if errorlevel 1 git remote add origin %REPO%
git remote set-url origin %REPO%
rem Liga a trava de seguranca (.githooks\pre-commit), que barra chaves e senhas
git config core.hooksPath .githooks

echo Separando os arquivos...
git add -A
if errorlevel 1 goto erro

git diff --cached --quiet
if not errorlevel 1 goto enviar
git commit -q -m "Atualiza o Vrau"
if errorlevel 1 goto segredo

:enviar
echo Enviando. Se abrir uma janela do GitHub, entre com a sua conta...
git push -u origin HEAD:main
if errorlevel 1 goto erroenvio
echo.
echo Pronto: https://github.com/ebj355/vrau
pause
exit /b 0

:semgit
echo Instale o Git em https://git-scm.com/download/win e rode este atalho de novo.
pause
exit /b 1

:segredo
git reset -q >nul 2>nul
echo.
echo Nada foi enviado. O motivo esta na mensagem acima.
echo Se for uma chave, tire do arquivo e rode este atalho de novo.
pause
exit /b 1

:erroenvio
echo.
echo Nao foi enviado. Seus arquivos continuam aqui. O motivo esta na mensagem acima.
pause
exit /b 1

:erro
echo.
echo Parou antes de enviar. O motivo esta na mensagem acima.
pause
exit /b 1
