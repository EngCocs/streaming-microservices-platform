#!/usr/bin/env bash
# Quetxal TV smoke tests for cloud ingress or local reverse proxy.
# Usage: BASE_URL=http://8.232.127.115 bash scripts/smoke-tests.sh
set -euo pipefail

BASE_URL="${BASE_URL:-http://8.232.127.115}"
TIMEOUT_SECONDS="${TIMEOUT_SECONDS:-20}"

tmp_dir="$(mktemp -d)"
trap 'rm -rf "${tmp_dir}"' EXIT

curl_check() {
  local label="$1"
  local url="$2"
  local output="$3"
  echo "[smoke] ${label}: ${url}"
  curl --fail --silent --show-error --max-time "${TIMEOUT_SECONDS}" "${url}" > "${output}"
}

python_bin="python3"
if ! command -v python3 >/dev/null 2>&1; then
  python_bin="python"
fi

curl_check "frontend" "${BASE_URL}/" "${tmp_dir}/frontend.html"
curl_check "gateway docs" "${BASE_URL}/docs" "${tmp_dir}/docs.json"
curl_check "catalog" "${BASE_URL}/api/catalog" "${tmp_dir}/catalog.json"

first_id="$("${python_bin}" - "${tmp_dir}/catalog.json" <<'PY'
import json
import sys
from pathlib import Path

data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
candidates = []

def visit(value):
    if isinstance(value, list):
        candidates.extend(item for item in value if isinstance(item, dict))
    elif isinstance(value, dict):
        for key in ("items", "data", "contents", "catalog", "results"):
            if key in value:
                visit(value[key])

visit(data)
for item in candidates:
    content_id = item.get("contentId") or item.get("content_id") or item.get("id")
    if content_id:
        print(content_id)
        raise SystemExit(0)

raise SystemExit("Catalog response did not contain a content id")
PY
)"

curl_check "catalog detail" "${BASE_URL}/api/catalog/${first_id}" "${tmp_dir}/catalog-detail.json"

plans_url="${BASE_URL}/api/plans?currency=GTQ"
echo "[smoke] plans: ${plans_url}"
plans_status="$(curl --silent --show-error --max-time "${TIMEOUT_SECONDS}" --output "${tmp_dir}/plans.json" --write-out "%{http_code}" "${plans_url}")"
if [ "${plans_status}" = "404" ]; then
  echo "[smoke] plans endpoint not present; skipping optional check"
elif [ "${plans_status}" -lt 200 ] || [ "${plans_status}" -ge 300 ]; then
  echo "[smoke] plans endpoint failed with HTTP ${plans_status}" >&2
  exit 1
fi

echo "[smoke] completed successfully"
