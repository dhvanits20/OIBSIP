@echo off
title PizzaCraft - Full-Stack Launcher
cd /d "%~dp0"

echo Starting PizzaCraft Backend (http://localhost:5000)...
if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  pushd backend
  call npm.cmd install
  popd
)
start "PizzaCraft Backend" cmd /k "cd /d "%~dp0backend" && node server.js"

echo Starting PizzaCraft Frontend (http://localhost:5173)...
if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  pushd frontend
  call npm.cmd install
  popd
)
start "PizzaCraft Frontend" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"
echo PizzaCraft is running!
