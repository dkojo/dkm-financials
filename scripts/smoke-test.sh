#!/usr/bin/env bash
# End-to-end checks against a running API: the same sign-in and role tests done by hand in Swagger.
# Usage: API=http://localhost:4000 CLIENT_PASSWORD=... ADMIN_PASSWORD=... scripts/smoke-test.sh
set -euo pipefail

API="${API:-http://localhost:4000}"
: "${CLIENT_PASSWORD:?set CLIENT_PASSWORD}"
: "${ADMIN_PASSWORD:?set ADMIN_PASSWORD}"
fail=0

check() { # check <name> <expected status> <actual status>
  if [ "$2" = "$3" ]; then echo "✓ $1 ($3)"; else echo "✗ $1: expected $2, got $3"; fail=1; fi
}
status() { curl -s -o /dev/null -w "%{http_code}" "$@"; }
login() { # login <email> <password> <portal> -> prints token, or nothing
  curl -s -X POST "$API/auth/login" -H 'content-type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$2\",\"portal\":\"$3\"}" | jq -r '.token // empty'
}

echo "Waiting for $API/ready ..."
for _ in $(seq 1 30); do
  [ "$(status "$API/ready")" = 200 ] && break
  sleep 1
done
check "API ready" 200 "$(status "$API/ready")"

client=$(login morgan.taylor@example.com "$CLIENT_PASSWORD" client)
check "client can sign in" yes "$([ -n "$client" ] && echo yes || echo no)"
check "client reads own overview" 200 "$(status -H "authorization: Bearer $client" "$API/me/overview")"
check "client blocked from admin data" 403 "$(status -H "authorization: Bearer $client" "$API/admin/overview")"

admin=$(login admin@example.com "$ADMIN_PASSWORD" admin)
check "admin can sign in" yes "$([ -n "$admin" ] && echo yes || echo no)"
check "admin reads admin overview" 200 "$(status -H "authorization: Bearer $admin" "$API/admin/overview")"
check "admin refused on client portal" 401 "$(status -X POST "$API/auth/login" -H 'content-type: application/json' \
  -d "{\"email\":\"admin@example.com\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"client\"}")"

check "wrong password refused" 401 "$(status -X POST "$API/auth/login" -H 'content-type: application/json' \
  -d '{"email":"nobody@example.com","password":"wrong","portal":"client"}')"
check "no token refused" 401 "$(status "$API/me/overview")"

check "client signs out" 204 "$(status -X POST -H "authorization: Bearer $client" "$API/auth/logout")"
check "token dead after sign-out" 401 "$(status -H "authorization: Bearer $client" "$API/me/overview")"

[ "$fail" = 0 ] && echo "All smoke tests passed." || { echo "Smoke tests FAILED."; exit 1; }
