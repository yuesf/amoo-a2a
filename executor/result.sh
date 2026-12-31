#!/usr/bin/env bash
# 用法: result.sh <task_id> <state> <text...>
set -euo pipefail
BASE="${AMOO_BASE_URL:?请设置 AMOO_BASE_URL，例如 http://<gateway>/a2a}"
KEY=$(cat "${AMOO_KEY_FILE:-$HOME/.config/amoo-a2a/key}")
TID="$1"; STATE="$2"; shift 2
TEXT="$*"
python3 - "$BASE" "$KEY" "$TID" "$STATE" "$TEXT" <<'PY'
import json,sys,urllib.request
base,key,tid,state,text=sys.argv[1:6]
body=json.dumps({"task_id":tid,"state":state,"text":text}).encode()
req=urllib.request.Request(base+"/queue/result",data=body,method="POST",
    headers={"Content-Type":"application/json","Authorization":"Bearer "+key})
print(urllib.request.urlopen(req,timeout=15).read().decode())
PY
