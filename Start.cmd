@echo off
cd /d "%~dp0"
set "NEON_NODE=%~dp0runtime\node.exe"
if exist "%NEON_NODE%" goto launch
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js runtime not found. Use the complete portable package or install Node.js 20 or later.
  pause
  exit /b 1
)
set "NEON_NODE=node.exe"
:launch
"%NEON_NODE%" "%~dp0server.mjs" --open
if errorlevel 1 pause
