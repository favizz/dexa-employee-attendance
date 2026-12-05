#!/usr/bin/env bash
# End-to-end check against a running stack, including input limits at their boundaries. Creates a fresh employee each run, so it can be re-run safely.
#   bash scripts/smoke-test.sh [http://localhost:3000/api]
set -u
A=${1:-http://localhost:3000/api}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
PASS=0; FAIL=0
# 1x1 JPEG
printf '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=' | base64 -d > "$TMP/p.jpg"
echo "not an image" > "$TMP/fake.jpg"

check() { # name expected-status actual-status
  if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "  ok   $1 ($3)"; else FAIL=$((FAIL+1)); echo "  FAIL $1: expected $2, got $3"; fi
}
code() { curl -s -o "$TMP/body" -w '%{http_code}' "$@"; }
field() { node -e "const d=JSON.parse(require('fs').readFileSync('$TMP/body','utf8'));console.log($1)"; }
login() { code -X POST "$A/auth/login" -H 'content-type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}"; }

echo "Auth"
check "health" 200 "$(code "$A/health")"
check "wrong password" 401 "$(login hr@dexa.test wrong)"
check "HR login" 200 "$(login hr@dexa.test 'Password123!')"; HR=$(field d.accessToken)
check "no token" 401 "$(code "$A/me")"

echo "HR: employee master data"
EMAIL="smoke$(date +%s)@dexa.test"
check "list employees" 200 "$(code "$A/employees?search=a&limit=5" -H "authorization: Bearer $HR")"
check "departments" 200 "$(code "$A/departments" -H "authorization: Bearer $HR")"
check "create invalid" 400 "$(code -X POST "$A/employees" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d '{"fullName":"X","email":"bad"}')"
NEW="{\"fullName\":\"Smoke Tester\",\"email\":\"$EMAIL\",\"departmentId\":2,\"jobPosition\":\"QA Engineer\",\"employmentStatus\":\"CONTRACT\",\"joinDate\":\"2026-12-01\",\"password\":\"Welcome123\"}"
check "create employee" 201 "$(code -X POST "$A/employees" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d "$NEW")"; ID=$(field d.id); echo "       code $(field d.employeeCode)"
check "duplicate email" 409 "$(code -X POST "$A/employees" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d "$NEW")"
check "update employee" 200 "$(code -X PATCH "$A/employees/$ID" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d '{"jobPosition":"Senior QA Engineer"}')"
check "get employee" 200 "$(code "$A/employees/$ID" -H "authorization: Bearer $HR")"

echo "Input limits (same rules as the forms)"
emp() { code -X POST "$A/employees" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d "$1"; }
LONG61="B$(printf 'c%.0s' $(seq 1 60))"; LONG60="B$(printf 'c%.0s' $(seq 1 59))"
base() { echo "{\"fullName\":\"$1\",\"email\":\"$2\",\"departmentId\":2,\"jobPosition\":\"QA\",\"employmentStatus\":\"INTERN\",\"joinDate\":\"$3\",\"password\":\"$4\"${5:-}}"; }
S=$(date +%s)
check "name 61 chars rejected" 400 "$(emp "$(base "$LONG61" "l1$S@dexa.test" 2026-12-01 Welcome123)")"
check "name 60 chars accepted" 201 "$(emp "$(base "$LONG60" "l2$S@dexa.test" 2026-12-01 Welcome123)")"
check "name with digits rejected" 400 "$(emp "$(base "Budi 2" "l3$S@dexa.test" 2026-12-01 Welcome123)")"
check "password 7 chars rejected" 400 "$(emp "$(base "Short Pass" "l4$S@dexa.test" 2026-12-01 Welcom1)")"
check "join date before 1969 rejected" 400 "$(emp "$(base "Old Timer" "l5$S@dexa.test" 1968-12-31 Welcome123)")"
check "phone with 8 digits rejected" 400 "$(emp "$(base "Short Phone" "l8$S@dexa.test" 2026-12-01 Welcome123 ',"phone":"02112345"')")"
check "phone with 9 digits accepted" 201 "$(emp "$(base "Landline Phone" "l9$S@dexa.test" 2026-12-01 Welcome123 ',"phone":"021123456"')")"
check "phone with letters rejected" 400 "$(emp "$(base "Phone Test" "l6$S@dexa.test" 2026-12-01 Welcome123 ',"phone":"0812abc"')")"
check "unknown field rejected" 400 "$(emp "$(base "Extra Field" "l7$S@dexa.test" 2026-12-01 Welcome123 ',"salary":1')")"

echo "Employee: WFH attendance"
check "employee login" 200 "$(login "$EMAIL" Welcome123)"; EMP=$(field d.accessToken)
check "employee blocked from HR API" 403 "$(code "$A/employees" -H "authorization: Bearer $EMP")"
check "today (none yet)" 200 "$(code "$A/attendance/today" -H "authorization: Bearer $EMP")"
check "clock out before in" 400 "$(code -X POST "$A/attendance/clock-out" -H "authorization: Bearer $EMP" -F "photo=@$TMP/p.jpg;type=image/jpeg")"
check "clock in without photo" 400 "$(code -X POST "$A/attendance/clock-in" -H "authorization: Bearer $EMP" -F note=x)"
check "clock in with fake image" 400 "$(code -X POST "$A/attendance/clock-in" -H "authorization: Bearer $EMP" -F "photo=@$TMP/fake.jpg;type=image/jpeg")"
NOTE256=$(printf 'n%.0s' $(seq 1 256))
check "clock in with 256-char note" 400 "$(code -X POST "$A/attendance/clock-in" -H "authorization: Bearer $EMP" -F "photo=@$TMP/p.jpg;type=image/jpeg" -F "note=$NOTE256")"
check "clock in" 201 "$(code -X POST "$A/attendance/clock-in" -H "authorization: Bearer $EMP" -F "photo=@$TMP/p.jpg;type=image/jpeg" -F 'note=Working from home')"; AID=$(field d.id)
check "clock in twice" 409 "$(code -X POST "$A/attendance/clock-in" -H "authorization: Bearer $EMP" -F "photo=@$TMP/p.jpg;type=image/jpeg")"
check "clock out" 201 "$(code -X POST "$A/attendance/clock-out" -H "authorization: Bearer $EMP" -F "photo=@$TMP/p.jpg;type=image/jpeg")"
check "clock out twice" 409 "$(code -X POST "$A/attendance/clock-out" -H "authorization: Bearer $EMP" -F "photo=@$TMP/p.jpg;type=image/jpeg")"
check "own history" 200 "$(code "$A/attendance/me" -H "authorization: Bearer $EMP")"
check "own photo" 200 "$(code "$A/attendance/$AID/photo/in" -H "authorization: Bearer $EMP")"

echo "HR: monitoring (view only)"
check "attendance list by name" 200 "$(code "$A/attendance?search=Smoke%20Tester" -H "authorization: Bearer $HR")"; echo "       rows $(field d.total)"
check "HR views photo" 200 "$(code "$A/attendance/$AID/photo/out" -H "authorization: Bearer $HR")"
check "dashboard summary" 200 "$(code "$A/dashboard/summary" -H "authorization: Bearer $HR")"
check "HR cannot deactivate self" 400 "$(code -X PATCH "$A/employees/1" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d '{"isActive":false}')"
check "deactivate employee" 200 "$(code -X PATCH "$A/employees/$ID" -H "authorization: Bearer $HR" -H 'content-type: application/json' -d '{"isActive":false}')"
check "inactive employee cannot log in" 403 "$(login "$EMAIL" Welcome123)"

echo "$PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
