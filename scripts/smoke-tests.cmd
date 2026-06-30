@echo off
setlocal enabledelayedexpansion

set "BASE_URL=%~1"
if "%BASE_URL%"=="" set "BASE_URL=http://8.232.127.115"

set "EVIDENCE_DIR=docs\fase3\evidencias"
if not exist "%EVIDENCE_DIR%" mkdir "%EVIDENCE_DIR%"
set "EVIDENCE_FILE=%EVIDENCE_DIR%\smoke-cmd-last.txt"

echo Quetxal TV smoke test > "%EVIDENCE_FILE%"
echo Base URL: %BASE_URL% >> "%EVIDENCE_FILE%"
echo Timestamp: %DATE% %TIME% >> "%EVIDENCE_FILE%"
echo. >> "%EVIDENCE_FILE%"

set "FAILED=0"

call :check "/" "frontend" "no5xx"
call :check "/health" "health" "no5xx"
call :check "/cities" "cities" "no5xx"
call :check "/billboard" "billboard" "no5xx"
call :check "/seats?functionId=1" "seats optional" "optional"

echo. >> "%EVIDENCE_FILE%"
if "%FAILED%"=="0" (
  echo Smoke test completed without 5xx/critical failures.
  echo RESULT=PASS >> "%EVIDENCE_FILE%"
  exit /b 0
) else (
  echo Smoke test failed. See %EVIDENCE_FILE%.
  echo RESULT=FAIL >> "%EVIDENCE_FILE%"
  exit /b 1
)

:check
set "PATH_URL=%~1"
set "LABEL=%~2"
set "MODE=%~3"
set "URL=%BASE_URL%%PATH_URL%"

for /f "usebackq delims=" %%S in (`curl.exe -L -s -o NUL -w "%%{http_code}" --max-time 20 "%URL%"`) do set "STATUS=%%S"
if "%STATUS%"=="" set "STATUS=000"

echo [%LABEL%] %URL% HTTP_STATUS=%STATUS%
echo [%LABEL%] %URL% HTTP_STATUS=%STATUS% >> "%EVIDENCE_FILE%"

if "%MODE%"=="no5xx" (
  if "%STATUS%"=="000" set "FAILED=1"
  if %STATUS% GEQ 500 set "FAILED=1"
  goto :eof
)

if "%MODE%"=="optional" (
  if "%STATUS%"=="000" set "FAILED=1"
  if %STATUS% GEQ 500 set "FAILED=1"
  goto :eof
)

goto :eof
