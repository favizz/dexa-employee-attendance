#!/usr/bin/env bash
# Read-only check of a deployed instance: signs in with the demo accounts and reads each area.
# It changes no data, so it is safe to run against production after every deploy.
#   bash scripts/prod-check.sh https://<app>/api
set -u
A=${1:?usage: prod-check.sh <api base url>}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
PASS=0; FAIL=0
check() { if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "  ok   $1 ($3)"; else FAIL=$((FAIL+1)); echo "  FAIL $1: expected $2, got $3"; fi; }
code() { curl -s -o "$TMP/body" -w '%{http_code}' "$@"; }
token() { node -e "console.log(JSON.parse(require('fs').readFileSync('$TMP/body','utf8')).accessToken)"; }
login() { code -X POST "$A/auth/login" -H 'content-type: application/json' -d "{\"email\":\"$1\",\"password\":\"Password123!\"}"; }

check "health" 200 "$(code "$A/health")"
check "web app" 200 "$(code "${A%/api}/")"
check "HR login" 200 "$(login hr@dexa.test)"; HR=$(token)
check "HR dashboard" 200 "$(code "$A/dashboard/summary" -H "authorization: Bearer $HR")"
check "employee directory" 200 "$(code "$A/employees" -H "authorization: Bearer $HR")"
check "attendance monitoring" 200 "$(code "$A/attendance" -H "authorization: Bearer $HR")"
check "employee login" 200 "$(login budi@dexa.test)"; EMP=$(token)
check "today's schedule" 200 "$(code "$A/attendance/today" -H "authorization: Bearer $EMP")"
check "own history" 200 "$(code "$A/attendance/me" -H "authorization: Bearer $EMP")"
check "employee blocked from HR API" 403 "$(code "$A/employees" -H "authorization: Bearer $EMP")"
echo "$PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
