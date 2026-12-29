@echo off
setlocal
cd /d "%~dp0"
docker compose -f noor-foods-db\compose.yaml up -d --build --wait
if errorlevel 1 (
  echo Noor Foods could not start. Make sure Docker Desktop is running.
  pause
  exit /b 1
)
start "" "http://localhost:5500"
echo Noor Foods is running at http://localhost:5500
endlocal
