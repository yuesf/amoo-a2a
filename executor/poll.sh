#!/usr/bin/env bash
# 取待执行任务（服务端路由）。无任务时输出 {"tasks":[]}
set -euo pipefail
BASE="${AMOO_BASE_URL:?请设置 AMOO_BASE_URL，例如 http://<gateway>/a2a}"
KEY=$(cat "${AMOO_KEY_FILE:-$HOME/.config/amoo-a2a/key}")
curl -fsS -m 15 "$BASE/queue/pending?worker=amoo-live&route=server&max=5" -H "Authorization: Bearer $KEY"
