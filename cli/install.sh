#!/usr/bin/env bash
# Amoo A2A CLI installer
#   curl -fsSL <gateway>/install.sh | bash -s -- <agent-name> <enroll-token>
set -euo pipefail

BASE="${AMOO_BASE_URL:-}"
[ -n "$BASE" ] || { echo "缺少网关地址：请设置 AMOO_BASE_URL 或 AMOO_URL" >&2; exit 1; }
NAME="${1:-${AMOO_AGENT:-}}"
TOKEN="${2:-${AMOO_ENROLL_TOKEN:-}}"

command -v python3 >/dev/null 2>&1 || { echo "需要 python3，请先安装" >&2; exit 1; }

DEST="${AMOO_BIN:-}"
if [ -z "$DEST" ]; then
  if [ -w /usr/local/bin ] 2>/dev/null; then DEST=/usr/local/bin/amoo
  else DEST="$HOME/.local/bin/amoo"; fi
fi

TMP="$(mktemp)"
CURL_EXTRA=""
case "${AMOO_INSECURE:-}" in 1|true|yes) CURL_EXTRA="-k";; esac
curl -fsSL $CURL_EXTRA "$BASE/amoo.py" -o "$TMP"
mkdir -p "$(dirname "$DEST")"
install -m 755 "$TMP" "$DEST" 2>/dev/null || { cp "$TMP" "$DEST"; chmod 755 "$DEST"; }
rm -f "$TMP"
echo "已安装: $DEST"

if [ -n "$NAME" ] && [ -n "$TOKEN" ]; then
  "$DEST" bind --url "$BASE" --name "$NAME" --token "$TOKEN"
else
  echo "未自动绑定。稍后执行: $DEST bind --url $BASE --name <agent> --token <enroll-token>"
fi
