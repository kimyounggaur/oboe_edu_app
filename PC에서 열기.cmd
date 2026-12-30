@echo off
cd /d "%~dp0"
node scripts\serve.mjs 4173 --open
if errorlevel 1 pause
