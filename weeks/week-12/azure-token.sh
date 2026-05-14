#!/usr/bin/env bash
# azure-token.sh — Log in to Azure (if needed) and
# export a fresh AZURE_ACCESS_TOKEN.
#
# Usage:
#   source azure-token.sh
#
# IMPORTANT: you must "source" this script (not execute it)
# so the exported variable is available in your current shell.

# ── Must be sourced, not executed ────────────────────
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  echo "❌ Don't run this script directly. Source it:"
  echo ""
  echo "   source $0"
  echo ""
  exit 1
fi

TENANT="321de069-a143-446d-9a47-e354064fa900"
RESOURCE="https://cognitiveservices.azure.com"
MIN_REMAINING=300

# ── Helper: check if token is still usable ───────────
_token_is_valid() {
  local info expires_on now remaining
  info=$(
    az account get-access-token \
      --resource "$RESOURCE" \
      --query "{token:accessToken, expires_on:expires_on}" \
      -o tsv 2>/dev/null
  ) || return 1
  [ -z "$info" ] && return 1

  expires_on=$(echo "$info" | cut -f2)
  now=$(date +%s)
  remaining=$((expires_on - now))

  if [ "$remaining" -gt "$MIN_REMAINING" ]; then
    TOKEN=$(echo "$info" | cut -f1)
    EXPIRES_ON="$expires_on"
    return 0
  fi
  return 1
}

# ── Helper: format expiry for display ────────────────
_fmt_expires() {
  date -d "@$EXPIRES_ON" 2>/dev/null \
    || date -r "$EXPIRES_ON" 2>/dev/null \
    || echo "$EXPIRES_ON"
}

# ── 1. Try cached token (with expiry check) ─────────
if _token_is_valid; then
  export AZURE_ACCESS_TOKEN="$TOKEN"
  echo "✅ Token is current (expires: $(_fmt_expires))"
  return 0
fi

# ── 2. Force a fresh token (session may still work) ──
echo "🔄 Token expired or expiring soon. Refreshing..."
az account get-access-token \
  --resource "$RESOURCE" > /dev/null 2>&1

if _token_is_valid; then
  export AZURE_ACCESS_TOKEN="$TOKEN"
  echo "✅ Token refreshed (expires: $(_fmt_expires))"
  return 0
fi

# ── 3. Session is dead — interactive login ───────────
echo "🔑 Session expired. Logging in..."
az login --tenant "$TENANT"

if _token_is_valid; then
  export AZURE_ACCESS_TOKEN="$TOKEN"
  echo "✅ Logged in, token set (expires: $(_fmt_expires))"
  return 0
fi

echo "❌ Login OK but could not get a valid token."
echo "   Check your subscription/tenant access."
return 1
