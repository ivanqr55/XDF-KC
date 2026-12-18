@echo off
setlocal
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

echo ==================================================
echo   Robot Admissions Library - Sync ^& Deploy
echo ==================================================
echo.

echo [1/2] Syncing latest content from WorkBuddy...
set "PYTHONUTF8=1"
py -3 tools\sync.py
if errorlevel 1 (
  echo.
  echo [ERROR] Sync failed. Deploy aborted.
  pause
  exit /b 1
)

echo.
echo [2/2] Deploying site to Cloudflare Pages...
set "CLOUDFLARE_ACCOUNT_ID=42600af898e652d5c75a093bb374d7c6"
call "%~dp0node_modules\.bin\wrangler.cmd" pages deploy site --project-name=robot-admissions-library --branch=main --commit-dirty=true
if errorlevel 1 (
  echo.
  echo [ERROR] Deploy failed. See messages above.
  pause
  exit /b 1
)

echo.
echo Done! Website: https://robot-admissions-library.pages.dev
echo (It may take a few seconds to take effect. Refresh the page to check.)
echo.
pause