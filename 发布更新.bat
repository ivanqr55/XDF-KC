@echo off
setlocal
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

echo ======================================================
echo   KC Resource Library - Deploy Worker (xdf-kc)
echo ======================================================
echo.
echo Note: daily content is managed online at https://kc.jerrykc.online/admin/
echo       No local sync or rebuild is needed after saving in the admin panel.
echo.

echo [0/2] Checking deployment dependencies...
if not exist "%~dp0node_modules\.bin\wrangler.cmd" (
  echo Installing wrangler ^(first run only^)...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed. Check Node.js and network, then retry.
    pause
    exit /b 1
  )
)

echo [1/2] Deploying Worker xdf-kc + site assets...
set "CLOUDFLARE_ACCOUNT_ID=42600af898e652d5c75a093bb374d7c6"
call "%~dp0node_modules\.bin\wrangler.cmd" deploy
if errorlevel 1 (
  echo.
  echo [ERROR] Worker deploy failed. See messages above.
  pause
  exit /b 1
)

echo.
echo [2/2] Pushing code changes to GitHub (ivanqr55/XDF-KC)...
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
  echo No code changes to commit.
  goto :done
)
git commit -m "Update resource library code" >nul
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
echo   Admin backend   : https://kc.jerrykc.online/admin/
echo   Front site      : https://kc.jerrykc.online/
echo (It may take a few seconds to take effect. Refresh the page to check.)
echo.
pause