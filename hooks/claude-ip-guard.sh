#!/usr/bin/env bash
# Pre-flight IP & region guard for Claude Code / Codex / Gemini CLI sessions.
# Checks current shell IPv4 (and optional IPv6) exit country before launching a CLI
# to catch accidental CN/HK/MO leaks or IPv6 Happy Eyeballs bypasses.
#
# Full browser multi-route check (DNS / WebRTC / AI endpoints): https://ping4u.cc/ip

set -euo pipefail

BLOCKED_COUNTRIES="${BLOCKED_COUNTRIES:-CN,HK,MO,RU,BY,KP,IR,SY,CU}"
ALLOWED_COUNTRIES="${ALLOWED_COUNTRIES:-}"
TRACE_URL="${TRACE_URL:-https://www.cloudflare.com/cdn-cgi/trace}"

extract_field() {
  local text="$1"
  local key="$2"
  echo "$text" | awk -F= -v k="$key" '$1 == k { print $2; exit }'
}

in_csv() {
  local needle="$1"
  local csv="$2"
  [[ ",${csv}," == *",${needle},"* ]]
}

check_country() {
  local label="$1"
  local loc="$2"
  if [[ -z "$loc" ]]; then
    return 0
  fi
  if [[ -n "$ALLOWED_COUNTRIES" ]]; then
    if ! in_csv "$loc" "$ALLOWED_COUNTRIES"; then
      echo "[BLOCK] ${label} exit country '${loc}' is not in ALLOWED_COUNTRIES (${ALLOWED_COUNTRIES})." >&2
      return 1
    fi
  elif in_csv "$loc" "$BLOCKED_COUNTRIES"; then
    echo "[BLOCK] ${label} exit country '${loc}' is in blocked/unsupported regions (${BLOCKED_COUNTRIES})." >&2
    return 1
  fi
  return 0
}

echo "== Ping4U Pre-Flight CLI IP Guard =="

V4_TRACE="$(curl -4 -sS --max-time 8 "$TRACE_URL" 2>/dev/null || true)"
if [[ -z "$V4_TRACE" ]]; then
  echo "[WARN] Failed to reach ${TRACE_URL} over IPv4. Check proxy / TUN status before launching CLI." >&2
  exit 2
fi

V4_IP="$(extract_field "$V4_TRACE" "ip")"
V4_LOC="$(extract_field "$V4_TRACE" "loc")"
echo "IPv4 egress : ${V4_IP:-unknown} (country: ${V4_LOC:-unknown})"

FAIL=0
check_country "IPv4" "$V4_LOC" || FAIL=1

# Optional IPv6 check: catch RFC 8305 Happy Eyeballs direct IPv6 leak
V6_TRACE="$(curl -6 -sS --max-time 5 "$TRACE_URL" 2>/dev/null || true)"
if [[ -n "$V6_TRACE" ]]; then
  V6_IP="$(extract_field "$V6_TRACE" "ip")"
  V6_LOC="$(extract_field "$V6_TRACE" "loc")"
  echo "IPv6 egress : ${V6_IP:-unknown} (country: ${V6_LOC:-unknown})"
  check_country "IPv6" "$V6_LOC" || FAIL=1
  if [[ -n "$V4_LOC" && -n "$V6_LOC" && "$V4_LOC" != "$V6_LOC" ]]; then
    echo "[BLOCK] Dual-stack mismatch: IPv4 (${V4_LOC}) != IPv6 (${V6_LOC}). Disable direct IPv6 or route both stacks identically." >&2
    FAIL=1
  fi
else
  echo "IPv6 egress : disabled / unreachable (good: no direct IPv6 bypass)"
fi

if [[ "$FAIL" -ne 0 ]]; then
  echo "" >&2
  echo "Refusing to proceed. Verify full multi-route split-tunnel & DNS/WebRTC leaks at:" >&2
  echo "  https://ping4u.cc/ip" >&2
  exit 1
fi

echo "[PASS] Egress country check passed (${V4_LOC})."
