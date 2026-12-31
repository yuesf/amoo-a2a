#!/usr/bin/env bash
# 阻塞等待任务：发现任务立即输出并退出；最多等 MAX_ITER*INTERVAL 秒
# 用法: wait.sh [MAX_ITER] [INTERVAL] [WORKER]
#   WORKER 默认 amoo-live；不同班次用不同身份，认领的任务互不可见
set -uo pipefail
BASE="${AMOO_BASE_URL:?请设置 AMOO_BASE_URL，例如 http://<gateway>/a2a}"
KEY=$(cat "${AMOO_KEY_FILE:-$HOME/.config/amoo-a2a/key}")
MAX_ITER="${1:-60}"      # 默认 60 次
INTERVAL="${2:-10}"      # 每次间隔 10 秒
WORKER="${3:-amoo-live}" # 认领身份
for i in $(seq 1 "$MAX_ITER"); do
  out=$(curl -fsS -m 12 "$BASE/queue/pending?worker=$WORKER&route=server&max=5" \
        -H "Authorization: Bearer $KEY" 2>/dev/null || echo '{"tasks":[]}')
  n=$(printf '%s' "$out" | python3 -c 'import json,sys
try: print(len(json.load(sys.stdin).get("tasks") or []))
except Exception: print(0)' 2>/dev/null || echo 0)
  if [ "$n" != "0" ]; then
    printf '%s\n' "$out"
    exit 0
  fi
  sleep "$INTERVAL"
done
echo '{"tasks":[]}'
