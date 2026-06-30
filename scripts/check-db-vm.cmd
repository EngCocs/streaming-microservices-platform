@echo off
setlocal

set "PROJECT_ID=project-4b24b3bf-1e2c-41b8-b73"
set "ZONE=us-central1-f"
set "VM_NAME=instance-20260609-081520"

echo [VM BD] Compute Engine instance
gcloud compute instances list --project "%PROJECT_ID%" --filter="name=%VM_NAME%"

echo.
echo [VM BD] docker ps
gcloud compute ssh "%VM_NAME%" --project "%PROJECT_ID%" --zone "%ZONE%" --command "docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'"

echo.
echo [VM BD] PostgreSQL databases
echo This command assumes the VM has local postgres access configured and does not print passwords.
gcloud compute ssh "%VM_NAME%" --project "%PROJECT_ID%" --zone "%ZONE%" --command "docker exec quetxal-postgres psql -U postgres -d postgres -c '\l' | grep -E 'db_auth|db_catalog|subscription_fx_db|playback_db|notification_db'"

endlocal
