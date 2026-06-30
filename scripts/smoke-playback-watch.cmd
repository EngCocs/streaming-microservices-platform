@echo off
setlocal enabledelayedexpansion

set "BASE_URL=%~1"
if "%BASE_URL%"=="" set "BASE_URL=http://8.232.127.115"

set "CONTENT_ID=%~2"
if "%CONTENT_ID%"=="" set "CONTENT_ID=9da453c6-81f4-421b-aa75-39fe90b14457"

if "%AUTH_TOKEN%"=="" (
  echo ERROR: set AUTH_TOKEN before running this script.
  echo Example:
  echo   set AUTH_TOKEN=REPLACE_WITH_TEMPORARY_TOKEN
  echo   scripts\smoke-playback-watch.cmd %BASE_URL% %CONTENT_ID%
  exit /b 2
)

echo [playback resume] %BASE_URL%/api/playback/resume/%CONTENT_ID%
curl.exe -i -H "Authorization: Bearer %AUTH_TOKEN%" -H "X-Profile-Id: 1" "%BASE_URL%/api/playback/resume/%CONTENT_ID%"
if errorlevel 1 exit /b 1

echo.
echo [watch-party websocket handshake]
echo Use the browser DevTools Network tab to confirm ws:// or wss:// connection to /watch-party.
echo The Kubernetes Ingress routes /watch-party to gateway:3000; token is intentionally not printed.

endlocal
