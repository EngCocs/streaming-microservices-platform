@echo off
setlocal

set "PROJECT_ID=project-4b24b3bf-1e2c-41b8-b73"
set "ZONE=us-central1-f"
set "VM_NAME=quetxal-tv-app-vm"
set "BASE_URL=%~1"
if "%BASE_URL%"=="" set "BASE_URL=http://APP_VM_EXTERNAL_IP"

echo [VM APP] Compute Engine instance
gcloud compute instances list --project "%PROJECT_ID%" --filter="name=%VM_NAME%"

echo.
echo [VM APP] docker ps
gcloud compute ssh "%VM_NAME%" --project "%PROJECT_ID%" --zone "%ZONE%" --command "docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'"

echo.
echo [VM APP] DB host variables must point to 10.128.0.3
gcloud compute ssh "%VM_NAME%" --project "%PROJECT_ID%" --zone "%ZONE%" --command "cd /opt/quetxal-tv && grep -E '^(DB_HOST|DB_PORT|DB_.*_NAME)=' .env"

echo.
echo [VM APP] HTTP checks
curl.exe -I "%BASE_URL%/"
curl.exe -I "%BASE_URL%/docs"
curl.exe -I "%BASE_URL%/api/catalog?page=1&pageSize=5"

endlocal
