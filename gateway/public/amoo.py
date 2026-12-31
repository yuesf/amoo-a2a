#!/usr/bin/env python3
"""amoo — CLI client for the Amoo A2A gateway. Zero deps. Python 3.8+."""
import argparse
import json
import os
import ssl
import stat
import sys
import time
import urllib.error
import urllib.request
import uuid

# 网关地址不写死：优先环境变量 AMOO_URL，其次 bind 写入的配置；两者都缺时给出明确提示
DEFAULT_URL = os.environ.get("AMOO_URL", "")
CFG_DIR = os.path.expanduser(os.environ.get("AMOO_CONFIG_DIR", "~/.config/amoo"))
CFG = os.path.join(CFG_DIR, "config.json")

EXIT_OK, EXIT_USAGE, EXIT_AUTH, EXIT_TIMEOUT, EXIT_UPSTREAM, EXIT_PENDING = 0, 2, 3, 4, 5, 6


def die(code, msg):
    sys.stderr.write("amoo: %s\n" % msg)
    sys.exit(code)


def load_cfg():
    try:
        with open(CFG) as f:
            return json.load(f)
    except Exception:
        return {}


def save_cfg(cfg):
    os.makedirs(CFG_DIR, exist_ok=True)
    with open(CFG, "w") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    os.chmod(CFG, stat.S_IRUSR | stat.S_IWUSR)


def cfg_or_env():
    c = load_cfg()
    url = os.environ.get("AMOO_URL") or c.get("url") or DEFAULT_URL
    key = os.environ.get("AMOO_KEY") or c.get("key")
    return url.rstrip("/"), key, c.get("agent") or "unnamed"



def _ssl_context(url):
    """https 支持：AMOO_CA 指向证书文件做校验；AMOO_INSECURE=1 则跳过校验（自签证书场景）。"""
    if not url.startswith("https"):
        return None
    ca = os.environ.get("AMOO_CA")
    if ca:
        return ssl.create_default_context(cafile=ca)
    if os.environ.get("AMOO_INSECURE") in ("1", "true", "yes"):
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        return ctx
    return None


def http(url, data=None, headers=None, timeout=30, method=None):
    body = None if data is None else json.dumps(data, ensure_ascii=False).encode()
    req = urllib.request.Request(url, data=body, method=method or ("POST" if body else "GET"))
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=_ssl_context(url)) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"error": raw.decode(errors="ignore")[:400]}
    except urllib.error.URLError as e:
        die(EXIT_UPSTREAM, "无法连接网关 %s (%s)" % (url, e.reason))


def rpc(method, params, rid=None, timeout=60):
    url, key, _ = cfg_or_env()
    if not url:
        die(EXIT_USAGE, "未配置网关地址：设置 AMOO_URL 或运行 amoo bind --url <gateway>")
    if not key:
        die(EXIT_AUTH, "尚未绑定，先运行: amoo bind --token <enroll-token> --name <agent>")
    code, res = http(url + "/", {"jsonrpc": "2.0", "id": rid or int(time.time() * 1000),
                                 "method": method, "params": params},
                     {"Authorization": "Bearer " + key}, timeout=timeout)
    if code == 401:
        die(EXIT_AUTH, "鉴权失败，key 无效或已被吊销。重新绑定: amoo bind --token ...")
    if code >= 400:
        die(EXIT_UPSTREAM, "网关返回 %s: %s" % (code, json.dumps(res, ensure_ascii=False)[:300]))
    if "error" in res:
        err = res["error"]
        die(EXIT_UPSTREAM, "%s (code=%s)" % (err.get("message"), err.get("code")))
    return res.get("result", {})


def text_of(task):
    out = []
    for a in task.get("artifacts") or []:
        for p in a.get("parts") or []:
            if p.get("kind") == "text":
                out.append(p.get("text") or "")
            elif p.get("kind") == "data":
                out.append(json.dumps(p.get("data"), ensure_ascii=False))
    if not out:
        st = task.get("status") or {}
        m = st.get("message") or {}
        for p in m.get("parts") or []:
            if p.get("kind") == "text":
                out.append(p.get("text") or "")
    return "\n".join(x for x in out if x).strip()


def cmd_bind(a):
    url = (a.url or DEFAULT_URL or "").rstrip("/")
    if not url:
        die(EXIT_USAGE, "缺少网关地址：amoo bind --url <gateway> --token <enroll-token> --name <agent>")
    payload = {"name": a.name, "token": a.token}
    code, res = http(url + "/enroll", payload)
    if code == 401:
        die(EXIT_AUTH, "enroll token 不正确")
    if code >= 400 or not res.get("key"):
        die(EXIT_UPSTREAM, "绑定失败: %s" % json.dumps(res, ensure_ascii=False)[:300])
    save_cfg({"url": url, "key": res["key"], "agent": a.name, "bound_at": int(time.time())})
    print("已绑定 agent=%s → %s" % (a.name, url))
    print("配置写入 %s（权限 600）" % CFG)
    c, h = http(url + "/healthz")
    print("连通性: %s" % ("ok" if h.get("ok") else "异常"))


def cmd_doctor(a):
    url, key, agent = cfg_or_env()
    print("url   : %s" % url)
    print("agent : %s" % agent)
    print("key   : %s" % (("已配置 " + key[:6] + "…" + key[-4:]) if key else "未配置"))
    if not key:
        die(EXIT_AUTH, "未绑定")
    c, h = http(url + "/healthz")
    print("health: %s" % ("ok" if h.get("ok") else "fail"))
    c, card = http(url + "/.well-known/agent-card.json")
    print("card  : %s skills=%d" % ("ok" if c == 200 else "fail", len(card.get("skills") or [])))
    task = rpc("message/send", {"message": {"role": "user", "messageId": "doctor-" + uuid.uuid4().hex,
                                            "parts": [{"kind": "text", "text": "ping"}]}})
    print("rpc   : ok task=%s state=%s" % (task.get("id"), (task.get("status") or {}).get("state")))
    rpc("tasks/cancel", {"id": task["id"]})


def cmd_card(a):
    url, _, _ = cfg_or_env()
    c, card = http(url + "/.well-known/agent-card.json")
    print(json.dumps(card, ensure_ascii=False, indent=2))


def cmd_send(a):
    mid = a.id or uuid.uuid4().hex
    task = rpc("message/send", {"message": {"role": "user", "messageId": mid,
                                            "parts": [{"kind": "text", "text": a.text}]}})
    if a.json:
        print(json.dumps(task, ensure_ascii=False))
        return
    print(task["id"])
    sys.stderr.write("已提交（messageId=%s）。取结果: amoo get %s\n" % (mid, task["id"]))


def cmd_ask(a):
    mid = a.id or uuid.uuid4().hex
    task = rpc("message/send", {"message": {"role": "user", "messageId": mid,
                                            "parts": [{"kind": "text", "text": a.text}]}})
    tid = task["id"]
    if a.json:
        sys.stderr.write("task=%s\n" % tid)
    deadline = time.time() + a.timeout
    last = task.get("status", {}).get("state")
    while time.time() < deadline:
        st = (task.get("status") or {}).get("state")
        if st != last:
            sys.stderr.write("state: %s\n" % st)
            last = st
        if task.get("final") or st in ("completed", "failed", "canceled", "rejected"):
            if a.json:
                print(json.dumps(task, ensure_ascii=False))
            else:
                body = text_of(task)
                if body:
                    print(body)
            if st == "completed":
                sys.exit(EXIT_OK)
            die(EXIT_UPSTREAM, "任务未成功完成: state=%s" % st)
        time.sleep(a.interval)
        task = rpc("tasks/get", {"id": tid})
        if task.get("final"):
            if a.json:
                print(json.dumps(task, ensure_ascii=False))
            else:
                print(text_of(task) or "(无输出)")
            sys.exit(EXIT_OK)
    sys.stderr.write("等待超时，任务仍在执行。稍后取: amoo get %s\n" % tid)
    sys.exit(EXIT_PENDING)


def cmd_get(a):
    task = rpc("tasks/get", {"id": a.task_id})
    print(json.dumps(task, ensure_ascii=False, indent=None if a.json else 2))


def cmd_cancel(a):
    task = rpc("tasks/cancel", {"id": a.task_id})
    print(json.dumps(task, ensure_ascii=False))


def cmd_tasks(a):
    url, key, _ = cfg_or_env()
    c, res = http(url + "/tasks?limit=%d" % a.limit, headers={"Authorization": "Bearer " + key})
    if c == 401:
        die(EXIT_AUTH, "鉴权失败")
    for r in res.get("tasks", []):
        print("%s  %-10s  %s" % (r.get("id"), r.get("state"), (r.get("text") or "")[:60]))


def cmd_install(a):
    src = os.path.abspath(sys.argv[0])
    dst = a.dest
    if os.path.abspath(dst) == src:
        print("已在目标位置: %s" % dst, file=sys.stderr)
        return
    os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
    with open(src, "rb") as f:
        data = f.read()
    with open(dst, "wb") as f:
        f.write(data)
    os.chmod(dst, 0o755)
    print("已安装到 %s" % dst)


def main():
    ap = argparse.ArgumentParser(prog="amoo", description="Amoo A2A CLI")
    sub = ap.add_subparsers(dest="cmd")

    p = sub.add_parser("bind", help="绑定网关并登记本 agent")
    p.add_argument("--url", default=None)
    p.add_argument("--token", required=True, help="enroll token")
    p.add_argument("--name", required=True, help="本 agent 的名字，用于审计与吊销")
    p.set_defaults(fn=cmd_bind)

    p = sub.add_parser("install", help="安装到指定路径")
    p.add_argument("--dest", default="/usr/local/bin/amoo")
    p.set_defaults(fn=cmd_install)

    p = sub.add_parser("doctor", help="自检")
    p.set_defaults(fn=cmd_doctor)

    p = sub.add_parser("card", help="打印 Agent Card")
    p.set_defaults(fn=cmd_card)

    p = sub.add_parser("ask", help="发任务并等结果")
    p.add_argument("text")
    p.add_argument("--id", default=None, help="幂等键，重试时必须复用")
    p.add_argument("--timeout", type=int, default=180)
    p.add_argument("--interval", type=float, default=3.0)
    p.add_argument("--json", action="store_true")
    p.set_defaults(fn=cmd_ask)

    p = sub.add_parser("send", help="只提交，不等结果")
    p.add_argument("text")
    p.add_argument("--id", default=None)
    p.add_argument("--json", action="store_true")
    p.set_defaults(fn=cmd_send)

    p = sub.add_parser("get", help="查询任务")
    p.add_argument("task_id")
    p.add_argument("--json", action="store_true")
    p.set_defaults(fn=cmd_get)

    p = sub.add_parser("cancel", help="取消任务")
    p.add_argument("task_id")
    p.set_defaults(fn=cmd_cancel)

    p = sub.add_parser("tasks", help="最近任务")
    p.add_argument("--limit", type=int, default=20)
    p.set_defaults(fn=cmd_tasks)

    a = ap.parse_args()
    if not getattr(a, "fn", None):
        ap.print_help()
        sys.exit(EXIT_USAGE)
    a.fn(a)


if __name__ == "__main__":
    main()
