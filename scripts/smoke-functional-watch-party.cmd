@echo off
setlocal

set "BASE_URL=%~1"
if "%BASE_URL%"=="" set "BASE_URL=http://8.232.127.115"

set "CONTENT_ID=%~2"
if "%CONTENT_ID%"=="" set "CONTENT_ID=9da453c6-81f4-421b-aa75-39fe90b14457"

node scripts\smoke-functional-watch-party.mjs "%BASE_URL%" "%CONTENT_ID%"
exit /b %ERRORLEVEL%
