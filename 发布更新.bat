@echo off
setlocal
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

echo ======================================================
echo   Robot Admissions Library - Sync, Deploy and Push
echo ======================================================
echo.

echo [1/4] Syncing latest content from WorkBuddy...
set "PYTHONUTF8=1"
py -3 tools\sync.py
if errorlevel 1 (
  echo.
  echo [ERROR] Sync failed. Deploy aborted.
  pause
  exit /b 1
)

echo.
echo [2/4] Deploying to Cloudflare Worker: xdf-kc...
set "CLOUDFLARE_ACCOUNT_ID=42600af898e652d5c75a093bb374d7c6"
call "%~dp0node_modules\.bin\wrangler.cmd" deploy
if errorlevel 1 (
  echo.
  echo [ERROR] Worker deploy failed. See messages above.
  pause
  exit /b 1
)

echo.
echo [3/4] Deploying backup copy to Cloudflare Pages...
call "%~dp0node_modules\.bin\wrangler.cmd" pages deploy site --project-name=robot-admissions-library --branch=main --commit-dirty=true
if errorlevel 1 (
  echo [WARN] Pages deploy failed - Worker xdf-kc is already updated, continuing.
)

echo.
echo [4/4] Pushing to GitHub (ivanqr55/XDF-KC)...
where git >nul 2>nul
if errorlevel 1 (
  echo [WARN] git not found, skipped GitHub push.
  goto :done
)
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo [WARN] Not a git repository, skipped GitHub push.
  goto :done
)
git add -A
git diff --cached --quiet
if not errorlevel 1 (
  echo No content changes to commit.
  goto :done
)
git commit -m "Update site content" >nul
if errorlevel 1 (
  echo [WARN] git commit failed, skipped GitHub push.
  goto :done
)
git push
if errorlevel 1 (
  echo [WARN] GitHub push failed - the site is already live on Cloudflare. Run "git push" later to retry.
)

:done
echo.
echo Done!
echo   Worker (primary): https://xdf-kc.ivanqr.workers.dev
echo   Pages  (backup) : https://robot-admissions-library.pages.dev
echo   GitHub repo     : https://github.com/ivanqr55/XDF-KC
echo (It may take a few seconds to take effect. Refresh the page to check.)
echo.
pause