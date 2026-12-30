@echo off
cd /d "%~dp0"
node scripts\serve.mjs 4174 --lan
if errorlevel 1 pause
