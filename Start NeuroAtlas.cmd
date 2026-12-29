@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\.bin\vite.cmd" (
  echo Please install Node.js 24 and run npm ci in this folder first.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Keep this window open while using NeuroAtlas. Press Ctrl+C to stop.
call npm.cmd run preview -- --host 127.0.0.1 --port 53172 --open
if errorlevel 1 pause
