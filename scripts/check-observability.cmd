@echo off
setlocal

echo [Monitoring] Pods and services
kubectl get pods -n monitoring
kubectl get svc -n monitoring

echo.
echo [Logging] Pods and services
kubectl get pods -n logging
kubectl get svc -n logging

echo.
echo Port-forward examples:
echo kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090
echo kubectl port-forward -n monitoring svc/kube-prometheus-stack-grafana 3000:80
echo kubectl port-forward -n logging svc/kibana-kibana 5601:5601

endlocal
