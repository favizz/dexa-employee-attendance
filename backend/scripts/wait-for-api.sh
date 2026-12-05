#!/usr/bin/env bash
# Waits until the API answers and the demo HR account can sign in (services up, migrations done).
#   bash scripts/wait-for-api.sh [http://localhost:3000/api] [seconds]
A=${1:-http://localhost:3000/api}
LIMIT=${2:-180}
for i in $(seq 1 "$LIMIT"); do
  status=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$A/auth/login" -H 'content-type: application/json' -d '{"email":"hr@dexa.test","password":"Password123!"}')
  if [ "$status" = 200 ]; then echo "API ready after ${i}s"; exit 0; fi
  sleep 1
done
echo "API not ready after ${LIMIT}s (last status $status)"; exit 1
