
# Pruebas del endpoint de auditoria
# Requisito: el stack debe estar corriendo (docker compose up)
#            y el usuario admin@quetxal.com debe existir.


BASE="http://localhost:3000"
ADMIN_EMAIL="admin@quetxal.com"
ADMIN_PASS="admin123"      

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 1 — Obtener access_token de administrador"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASS\"}")

echo "$LOGIN_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$LOGIN_RESPONSE"

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo ""
  echo "  No se pudo obtener el token. Verifica las credenciales o que el servicio esté levantado."
  exit 1
fi

echo ""
echo "  Token obtenido: ${TOKEN:0:40}..."

# Helper
auth_header="Authorization: Bearer $TOKEN"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 2 — Sin token → debe devolver 401"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  "$BASE/admin/reports/audit"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 3 — format=json (default)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s -X GET "$BASE/admin/reports/audit?format=json&limit=5" \
  -H "$auth_header" | python3 -m json.tool 2>/dev/null | head -40

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 4 — format=csv → descarga auditoria.csv"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s -X GET "$BASE/admin/reports/audit?format=csv&limit=100" \
  -H "$auth_header" \
  -o auditoria.csv

echo "Archivo guardado como auditoria.csv"
echo "Primeras 5 líneas:"
head -5 auditoria.csv

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 5 — Filtrar solo UPDATE en tabla accounts"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s "$BASE/admin/reports/audit?format=json&action=UPDATE&table_name=accounts" \
  -H "$auth_header" | python3 -m json.tool 2>/dev/null | head -30

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 6 — Filtrar por rango de fechas"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s "$BASE/admin/reports/audit?format=json&from=2024-01-01&to=2026-12-31&limit=10" \
  -H "$auth_header" | python3 -m json.tool 2>/dev/null | head -30

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 7 — format=pdf → debe responder 200 con mensaje"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s "$BASE/admin/reports/audit?format=pdf" \
  -H "$auth_header" | python3 -m json.tool 2>/dev/null

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 8 — formato inválido → debe devolver 400"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  "$BASE/admin/reports/audit?format=xlsx" \
  -H "$auth_header"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 9 — Verificar headers del CSV"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -sI "$BASE/admin/reports/audit?format=csv" \
  -H "$auth_header" | grep -E "Content-Type|Content-Disposition|X-Total"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PASO 10 — Swagger (ver endpoint documentado)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Abre en el navegador:"
echo "  http://localhost:3000/docs#/Admin%20%E2%80%94%20Auditor%C3%ADa"
echo ""
echo "✅  Pruebas finalizadas."
