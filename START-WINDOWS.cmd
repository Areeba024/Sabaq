@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm are required. Install Node 22.12 or later and reopen this file.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm ci
  if errorlevel 1 goto problem
)
if not exist "dist\index.html" (
  call npm run build
  if errorlevel 1 goto problem
)
echo Open http://localhost:3000 after Sabaq starts. Keep this window open.
call npm start
if errorlevel 1 goto problem
exit /b 0
:problem
echo Check the error above. If the MongoDB service is stopped, try npm run demo in this folder.
pause
exit /b 1
