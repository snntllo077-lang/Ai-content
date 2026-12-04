@echo off
chcp 65001 >nul
title FVV Favqulodda signal serveri
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js o'rnatilmagan: https://nodejs.org dan LTS versiyani o'rnating & pause & exit /b)
if not exist node_modules call npm install
node server.js
pause
