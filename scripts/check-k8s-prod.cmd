@echo off
setlocal

set "NAMESPACE=quetxal-tv-prod"

echo [GKE] Pods
kubectl get pods -n "%NAMESPACE%" -o wide

echo.
echo [GKE] Ingress
kubectl get ingress -n "%NAMESPACE%"
kubectl describe ingress quetxal-ingress -n "%NAMESPACE%"

echo.
echo [GKE] Deployment images
kubectl get deploy -n "%NAMESPACE%" -o custom-columns=NAME:.metadata.name,READY:.status.readyReplicas,IMAGE:.spec.template.spec.containers[*].image

echo.
echo [GKE] Internal DB deployments should be 0/0 or absent
kubectl get deploy db-server subscription-db playback-db notification-db -n "%NAMESPACE%"

echo.
echo [GKE] Certificates and Issuers
kubectl get issuer,certificate -n "%NAMESPACE%"

endlocal
