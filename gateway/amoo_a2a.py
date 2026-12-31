#!/usr/bin/env python3
"""A2A gateway for Amoo - JSON-RPC 2.0 over HTTP, zero third-party deps."""
import ast, datetime, json, os, re, secrets, sqlite3, threading, time, uuid, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

PORT = int(os.environ.get("A2A_PORT", "8790"))
# 数据目录默认取脚本所在目录：db、keys、enroll_token、files、public 都放在这里
DATA_DIR = os.environ.get("A2A_DATA_DIR", os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.environ.get("A2A_DB", os.path.join(DATA_DIR, "a2a.db"))
KEYS_PATH = os.environ.get("A2A_KEYS", os.path.join(DATA_DIR, "keys.json"))
# 对外地址必须由部署侧通过 A2A_PUBLIC_URL 指定，仓库内不写任何真实主机
PUBLIC = os.environ.get("A2A_PUBLIC_URL", "http://localhost/a2a").rstrip("/")
EXEC_MODE = os.environ.get("A2A_EXEC_MODE", "queue")
VERSION = "1.0.0"

LOCK = threading.Lock()

SKILLS = [
    {"id": "device-control", "name": "设备控制", "description": "系统开关、闹钟日程、短信电话、相册检索、位置天气、导航拉起。",
     "tags": ["device", "android", "system"], "examples": ["打开手电筒", "明天7点叫我起床", "找去年在海边的照片"]},
    {"id": "web-research", "name": "联网检索与阅读", "description": "实时检索、网页正文抽取、站点内检索、事实核验。",
     "tags": ["search", "web"], "examples": ["查一下这家公司最近的融资情况", "把这个链接的正文提取出来"]},
    {"id": "doc-gen", "name": "文档生产", "description": "Word/Excel/PPT/PDF/Markdown/单页HTML 的生成与编辑。",
     "tags": ["document"], "examples": ["把这段内容整理成一页 Word", "把这个 PDF 拆成两半"]},
    {"id": "travel", "name": "出行与票务查询", "description": "酒店、机票、火车高铁、门票、路线规划与比价查询（不代下单）。",
     "tags": ["travel"], "examples": ["下周五去成都，看看机票和酒店", "从公司到虹桥站怎么走"]},
    {"id": "life-service", "name": "生活服务", "description": "缴费、话费、医保、快递、跑腿、点餐等生活服务入口（支付需本人在端侧确认）。",
     "tags": ["life"], "examples": ["查一下这个月电费", "附近有什么好喝的奶茶券"]},
    {"id": "automation", "name": "定时与自动化", "description": "创建、查询、暂停、删除定时任务。",
     "tags": ["schedule"], "examples": ["每天早上9点给我一份今日要闻"]},
]


def agent_card():
    return {
        "protocolVersion": "0.3.0",
        "name": "Amoo",
        "description": "STEPX Neo 内置智能助手的能力入口。接收自然语言任务，由 Amoo 在设备与云端执行后回传结果。",
        "url": PUBLIC,
        "preferredTransport": "JSONRPC",
        "version": VERSION,
        "provider": {"organization": "STEPX", "url": PUBLIC},
        "capabilities": {"streaming": True, "pushNotifications": True, "stateTransitionHistory": False},
        "defaultInputModes": ["text/plain", "application/json"],
        "defaultOutputModes": ["text/plain", "application/json"],
        "securitySchemes": {"bearer": {"type": "http", "scheme": "bearer", "bearerFormat": "opaque"}},
        "security": [{"bearer": []}],
        "skills": SKILLS,
    }


FILES_DIR = os.path.join(DATA_DIR, "files")


def _save_part_file(name_hint, mime, data_b64):
    """把 base64 附件落盘，返回 (文件名, 本地路径, 大小)。"""
    import base64
    os.makedirs(FILES_DIR, exist_ok=True)
    ext = ""
    if mime:
        ext = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp",
               "video/mp4": ".mp4", "audio/mpeg": ".mp3", "application/pdf": ".pdf"}.get(mime, "")
    if not ext and name_hint and "." in name_hint:
        ext = name_hint[name_hint.rfind("."):][:8]
    fn = uuid.uuid4().hex[:16] + ext
    raw = base64.b64decode(data_b64)
    fp = os.path.join(FILES_DIR, fn)
    with open(fp, "wb") as f:
        f.write(raw)
    return fn, fp, len(raw)


def _parse_file_parts(msg):
    """提取 file 类型的 part，返回描述文本列表。"""
    notes = []
    for p in (msg or {}).get("parts", []) or []:
        if p.get("kind") != "file":
            continue
        f = p.get("file") or {}
        mime = f.get("mimeType") or ""
        name = f.get("name") or ""
        try:
            if f.get("bytes"):
                fn, fp, size = _save_part_file(name, mime, f["bytes"])
                notes.append("[附件] %s（%s，%d 字节）本地路径 %s" % (fn, mime or "未知类型", size, fp))
            elif f.get("uri"):
                notes.append("[附件链接] %s（%s）" % (f["uri"], mime or "未知类型"))
        except Exception as e:
            notes.append("[附件解析失败] %s" % e)
    return notes


def _route_of(metadata):
    """metadata.route 决定执行端：server（默认，走定时任务/模型）或 device（走手机）。"""
    try:
        r = (metadata or {}).get("route")
    except Exception:
        r = None
    return "device" if r == "device" else "server"


def now_ms():
    return int(time.time() * 1000)


def db():
    c = sqlite3.connect(DB_PATH, timeout=10, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c


def _migrate_route():
    try:
        with db() as c:
            cols = [r[1] for r in c.execute("PRAGMA table_info(tasks)").fetchall()]
            if "route" not in cols:
                c.execute("ALTER TABLE tasks ADD COLUMN route TEXT DEFAULT 'server'")
                c.execute("UPDATE tasks SET route='server' WHERE route IS NULL")
                sys_stderr("migrate: route column added")
    except Exception as e:
        sys_stderr("migrate error: %s" % e)


def _migrate_title():
    try:
        with db() as c:
            cols = [r[1] for r in c.execute("PRAGMA table_info(tasks)").fetchall()]
            if "title" not in cols:
                c.execute("ALTER TABLE tasks ADD COLUMN title TEXT")
                sys_stderr("migrate: title column added")
    except Exception as e:
        sys_stderr("migrate title error: %s" % e)


def _migrate_share():
    try:
        with db() as c:
            cols = [r[1] for r in c.execute("PRAGMA table_info(shares)").fetchall()]
            if cols and "task_id" not in cols:
                c.execute("ALTER TABLE shares ADD COLUMN task_id TEXT")
                sys_stderr("migrate: shares.task_id added")
            c.execute("DROP INDEX IF EXISTS idx_share_ctx")
            c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_share_ctx2 ON shares(context_id) WHERE COALESCE(task_id,'')=''")
            c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_share_task ON shares(task_id) WHERE COALESCE(task_id,'')<>''")
    except Exception as e:
        sys_stderr("migrate share error: %s" % e)


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    with db() as c:
        c.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS tasks(
            id TEXT PRIMARY KEY,
            context_id TEXT,
            state TEXT NOT NULL,
            request_message_id TEXT,
            text TEXT,
            metadata TEXT,
            artifacts TEXT,
            status_text TEXT,
            error TEXT,
            remote TEXT,
            claimed_by TEXT,
            created INTEGER,
            updated INTEGER
        );
        CREATE UNIQUE INDEX IF NOT EXISTS idx_req_msg ON tasks(request_message_id);
        CREATE INDEX IF NOT EXISTS idx_state ON tasks(state);
        CREATE TABLE IF NOT EXISTS push_config(
            task_id TEXT PRIMARY KEY, url TEXT, token TEXT, created INTEGER
        );
        CREATE TABLE IF NOT EXISTS shares(
            share_id TEXT PRIMARY KEY,
            context_id TEXT,
            task_id TEXT,
            created INTEGER
        );
        """)


def task_json(r):
    t = {
        "kind": "task",
        "id": r["id"],
        "contextId": r["context_id"],
        "status": {"state": r["state"], "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S+08:00", time.localtime((r["updated"] or 0) / 1000))},
    }
    if r["status_text"]:
        t["status"]["message"] = {"role": "agent", "parts": [{"kind": "text", "text": r["status_text"]}], "messageId": uuid.uuid4().hex}
    if r["error"]:
        t["status"]["message"] = {"role": "agent", "parts": [{"kind": "text", "text": "失败：" + r["error"]}], "messageId": uuid.uuid4().hex}
    # 只回状态模式：任务 metadata 里带 result_mode=status 时不返回任何内容产物
    try:
        _md = json.loads(r["metadata"]) if r["metadata"] else {}
    except Exception:
        _md = {}
    _status_only = str((_md or {}).get("result_mode") or "") in ("status", "status_only")
    if _status_only:
        t.pop("status", None)
        t["status"] = {"state": r["state"],
                       "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S+08:00", time.localtime((r["updated"] or 0) / 1000))}
        if r["state"] in ("failed", "input-required") and (r["error"] or r["status_text"]):
            t["status"]["message"] = {"role": "agent", "parts": [
                {"kind": "text", "text": (r["error"] and ("失败：" + r["error"])) or r["status_text"]}],
                "messageId": uuid.uuid4().hex}
        if r["state"] in ("completed", "failed", "canceled", "rejected"):
            t["final"] = True
        return t
    arts = json.loads(r["artifacts"]) if r["artifacts"] else []
    if arts:
        t["artifacts"] = arts
    if r["state"] in ("completed", "failed", "canceled", "rejected"):
        t["final"] = True
    return t


def load_keys():
    try:
        with open(KEYS_PATH) as f:
            return json.load(f)
    except Exception:
        return {}


def text_of(msg):
    out = []
    for p in (msg or {}).get("parts", []) or []:
        if p.get("kind") == "text" and p.get("text"):
            out.append(p["text"])
        elif p.get("kind") == "data":
            out.append(json.dumps(p.get("data"), ensure_ascii=False))
    return "\n".join(out).strip()



def match_key(tok):
    if not tok:
        return None
    for name, k in load_keys().items():
        if k and tok == k:
            return name
    return None



# ---------------- 规则执行器（不经过模型，毫秒级完成） ----------------
OPS = {ast.Add: lambda a, b: a + b, ast.Sub: lambda a, b: a - b,
       ast.Mult: lambda a, b: a * b, ast.Div: lambda a, b: a / b,
       ast.FloorDiv: lambda a, b: a // b, ast.Mod: lambda a, b: a % b,
       ast.Pow: lambda a, b: a ** b}


def _eval(node):
    if isinstance(node, ast.Expression):
        return _eval(node.body)
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in OPS:
        return OPS[type(node.op)](_eval(node.left), _eval(node.right))
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.USub, ast.UAdd)):
        v = _eval(node.operand)
        return -v if isinstance(node.op, ast.USub) else v
    raise ValueError("表达式含不支持的写法")


def _fetch(url, timeout=8):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; AmooA2A/1.0)",
        "Accept": "text/html,application/xhtml+xml,text/plain,*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(400000)
        charset = r.headers.get_content_charset() or "utf-8"
    txt = raw.decode(charset, "replace")
    title = ""
    m = re.search(r"<title[^>]*>(.*?)</title>", txt, re.S | re.I)
    if m:
        title = re.sub(r"\s+", " ", m.group(1)).strip()[:120]
    body = re.sub(r"(?is)<(script|style|head)[^>]*>.*?</\1>", " ", txt)
    body = re.sub(r"(?s)<[^>]+>", " ", body)
    body = re.sub(r"&nbsp;?", " ", body)
    body = re.sub(r"&amp;?", "&", body)
    body = re.sub(r"&lt;?", "<", body)
    body = re.sub(r"&gt;?", ">", body)
    body = re.sub(r"[ \t\r\f\v]+", " ", body)
    body = re.sub(r"\n\s*\n+", "\n", body).strip()
    return title, body



WMO = {0: "晴", 1: "大部晴朗", 2: "多云", 3: "阴", 45: "有雾", 48: "雾凇",
       51: "小毛毛雨", 53: "毛毛雨", 55: "大毛毛雨", 56: "冻毛毛雨", 57: "强冻毛毛雨",
       61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "强冻雨",
       71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒",
       80: "阵雨", 81: "较强阵雨", 82: "强阵雨", 85: "阵雪", 86: "强阵雪",
       95: "雷阵雨", 96: "雷阵雨伴小冰雹", 99: "雷阵雨伴大冰雹"}

STOPWORDS = ["天气预报", "天气怎么样", "天气如何", "天气怎样", "查一下天气", "帮我看看",
             "天气", "气温", "温度", "怎么样", "怎样", "如何", "查一下", "查下", "查询", "查看",
             "帮我", "请", "今天", "明天", "后天", "现在", "一下", "的", "呢", "吗", "？", "?", "。", "，"]


def _get_json(url, timeout=8):
    req = urllib.request.Request(url, headers={"User-Agent": "AmooA2A/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def weather_reply(text):
    s = text
    day = 0
    if "后天" in s:
        day = 2
    elif "明天" in s:
        day = 1
    for w in STOPWORDS:
        s = s.replace(w, "")
    city = s.strip(" ，,。.：:的")
    if not city or len(city) > 12:
        return "请说明城市，例如「上海天气」「明天南京天气」。"
    try:
        g = _get_json("https://geocoding-api.open-meteo.com/v1/search?name=%s&count=1&language=zh&format=json"
                      % urllib.parse.quote(city))
        items = g.get("results") or []
        if not items:
            return "没找到城市「%s」，换个写法再试。" % city
        it = items[0]
        lat, lon = it["latitude"], it["longitude"]
        label = it.get("name") or city
        admin = "·".join(x for x in [it.get("admin1"), it.get("country")] if x)
        w = _get_json("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s"
                      "&current=temperature_2m,relative_humidity_2m,weather_code"
                      "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max"
                      "&timezone=Asia%%2FShanghai&forecast_days=3" % (lat, lon))
        cur = w.get("current") or {}
        daily = w.get("daily") or {}
        days = daily.get("time") or []
        tmax = daily.get("temperature_2m_max") or []
        tmin = daily.get("temperature_2m_min") or []
        pop = daily.get("precipitation_probability_max") or []
        lines = []
        hdr = "%s%s · 查询时间 %s" % (label, ("（%s）" % admin) if admin else "", cur.get("time", "").replace("T", " "))
        lines.append(hdr)
        if cur:
            lines.append("实况：%s°C，湿度 %s%%，%s" % (
                cur.get("temperature_2m"), cur.get("relative_humidity_2m"),
                WMO.get(cur.get("weather_code"), "未知")))
        names = {0: "今天", 1: "明天", 2: "后天"}
        for i in range(min(3, len(days))):
            extra = ""
            if i < len(pop) and pop[i] is not None:
                extra = "，降水概率 %s%%" % pop[i]
            mark = " ←" if i == day else ""
            lines.append("%s %s：%s ~ %s°C%s%s" % (names[i], days[i], tmin[i] if i < len(tmin) else "?",
                                                  tmax[i] if i < len(tmax) else "?", extra, mark))
        lines.append("数据来源 Open-Meteo，仅供参考。")
        return "\n".join(lines)
    except Exception as e:
        return "天气查询失败：%s" % e


def try_rules(text):
    """返回 (handled, rule_name, result_text)。handled=False 表示交给模型队列。"""
    if os.environ.get("A2A_RULES", "on").lower() in ("off", "0", "false", "no"):
        return False, None, None
    t = (text or "").strip()
    low = t.lower()

    # 1) 当前时间
    if re.fullmatch(r"(现在几点|现在时间|当前时间|几点了|报时|what time is it|time)", low):
        now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
        return True, "clock", "现在是 %s（UTC+8）。" % now.strftime("%Y-%m-%d %H:%M:%S")

    # 2) 四则运算
    m = re.match(r"^(?:计算|算一下|算算|calc)\s*[:：]?\s*(.+)$", t, re.I)
    if m:
        expr = m.group(1).strip()
        if re.fullmatch(r"[0-9+\-*/%.()\s]+", expr):
            try:
                val = _eval(ast.parse(expr, mode="eval"))
                if isinstance(val, float) and val.is_integer():
                    val = int(val)
                return True, "calc", "%s = %s" % (expr, val)
            except Exception as e:
                return True, "calc", "算不出来：%s" % e
        return True, "calc", "只支持数字和 + - * / %% ( ) 的表达式。"

    # 3) 天气（规则直接查公开气象接口）
    if ("天气" in t or "气温" in t or "温度" in t) and len(t) <= 40 and "抓取" not in t:
        return True, "weather", weather_reply(t)

    # 4) 抓网页正文
    m = re.search(r"https?://[^\s，。；]+", t)
    if m and re.search(r"(抓取|获取|读取|读一下|打开|正文|内容|fetch|摘要|总结)", t, re.I):
        url = m.group(0)
        try:
            title, body = _fetch(url)
            body = body[:1200]
            out = ("来源：%s\n标题：%s\n\n%s" % (url, title or "(无标题)", body)) if body else ("来源：%s\n未取到正文内容。" % url)
            return True, "fetch", out
        except Exception as e:
            return True, "fetch", "抓取失败：%s" % e

    # 5) 健康探针
    if re.fullmatch(r"(ping|在吗|在不在|测试|test|hello|hi|你好)", low):
        return True, "ping", "收到，网关规则执行器在线（未经过模型）。"

    return False, None, None



def _janitor():
    """把长时间停在 working 的任务置为 failed，避免调用方无限等待。"""
    while True:
        try:
            time.sleep(20)
            cut = now_ms() - 150000          # 2.5 分钟无进展视为失败
            with LOCK, db() as c:
                rows = c.execute(
                    "SELECT id FROM tasks WHERE state='working' AND COALESCE(updated,0)<?",
                    (cut,)).fetchall()
                for r in rows:
                    c.execute(
                        "UPDATE tasks SET state='failed', status_text=?, error=?, updated=? WHERE id=?",
                        ("设备端未在 150 秒内回传结果（可能被系统冻结或对话页未在前台）",
                         "timeout", now_ms(), r["id"]))
                if rows:
                    sys_stderr("janitor: expired %d working tasks" % len(rows))
        except Exception as e:
            sys_stderr("janitor error: %s" % e)


def create_task(text, mid, who):
    with LOCK, db() as c:
        r = c.execute("SELECT * FROM tasks WHERE request_message_id=?", (mid,)).fetchone()
        if r:
            return r
        tid = "task-" + uuid.uuid4().hex[:16]
        cid = "ctx-" + uuid.uuid4().hex[:12]
        t = now_ms()
        c.execute("""INSERT INTO tasks(id,context_id,state,request_message_id,text,metadata,artifacts,status_text,error,remote,created,updated)
                     VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
                  (tid, cid, "submitted", mid, text, "{}", "[]", "已接收，等待执行", None, who, t, t))
        n = c.execute("UPDATE tasks SET route='server' WHERE id=? AND route IS NULL", (tid,))
        c.execute("UPDATE tasks SET route=? WHERE id=?", (_route_of(None), tid))
        row = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()

    # 规则命中则当场完成，不进队列、不经过模型
    handled, rule, out = try_rules(text)
    if handled:
        arts = json.dumps([{"artifactId": uuid.uuid4().hex, "name": rule,
                            "parts": [{"kind": "text", "text": out}]}], ensure_ascii=False)
        with LOCK, db() as c:
            c.execute("UPDATE tasks SET state='completed', artifacts=?, status_text=?, remote=?, updated=? WHERE id=?",
                      (arts, "由规则执行器完成（%s）" % rule, (who or "") + "+rule", now_ms(), tid))
            return c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    with db() as c:
        return c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()


PAGE = """<!doctype html><html lang=zh><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>Amoo A2A</title><style>
body{font-family:-apple-system,Segoe UI,Microsoft YaHei,sans-serif;background:#0f1115;color:#e6e8ee;
margin:0;padding:24px;max-width:760px}
h2{margin:0 0 6px;font-size:20px}
p.sub{color:#8b93a7;font-size:13px;margin:0 0 18px}
textarea{width:100%%;min-height:120px;background:#171a21;border:1px solid #2a2f3a;border-radius:10px;
color:#e6e8ee;padding:12px;font-size:15px;box-sizing:border-box}
button{margin-top:12px;background:#3b82f6;color:#fff;border:0;border-radius:10px;padding:12px 22px;
font-size:15px;cursor:pointer}
.card{background:#171a21;border:1px solid #2a2f3a;border-radius:10px;padding:14px;margin-top:18px}
pre{white-space:pre-wrap;word-break:break-word;font-size:13px;color:#b8c0d0;margin:6px 0 0}
a{color:#67a9ff}
.mono{font-family:ui-monospace,Consolas,monospace}
</style></head><body>%s</body></html>"""


def text_of_task(r):
    try:
        arts = json.loads(r["artifacts"]) if r["artifacts"] else []
    except Exception:
        arts = []
    out = []
    for a in arts:
        for pp in a.get("parts") or []:
            if pp.get("kind") == "text":
                out.append(pp.get("text") or "")
    if not out and r["status_text"]:
        out.append(r["status_text"])
    return "\n".join(x for x in out if x)


_ATT_RE = re.compile(r"\[附件\]\s+([^\n]+?)（([^）]*)）本地路径\s+(\S+)")
_LINK_RE = re.compile(r"\[附件链接\]\s+(\S+?)（([^）]*)）")


def _is_img(mime, name=""):
    m = (mime or "").lower()
    if m.startswith("image/"):
        return True
    n = (name or "").lower()
    return n.endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"))


def _files_dir_url(fn):
    return PUBLIC + "/files/" + os.path.basename(fn or "")


def admin_task(r, thread_count=None):
    """PC 管理台用的任务记录：含会话、输入附件、结果图片、产物文件。"""
    try:
        md = json.loads(r["metadata"]) if r["metadata"] else {}
    except Exception:
        md = {}
    try:
        arts = json.loads(r["artifacts"]) if r["artifacts"] else []
    except Exception:
        arts = []
    try:
        tj = task_json(r)
    except Exception:
        tj = {}
    out = text_of_task(r)
    # 只解析用户本轮原话里的附件；追问任务的 text 里拼了历史对话，不能把历史附件算到本轮
    show_text = (md or {}).get("user_text") or r["text"] or ""

    attachments, files = [], []
    for m in _ATT_RE.finditer(show_text):
        nm, info, path = m.group(1).strip(), m.group(2), m.group(3).strip()
        mime, size = info, None
        if "，" in info:
            mime, rest = info.split("，", 1)
            mm = re.search(r"(\d+)", rest or "")
            size = int(mm.group(1)) if mm else None
        mime = mime.strip()
        fn = os.path.basename(path)
        if not os.path.exists(os.path.join(FILES_DIR, fn)):
            continue
        attachments.append({"name": nm, "mime": mime, "size": size,
                            "url": _files_dir_url(fn), "rel": "files/" + fn,
                            "image": _is_img(mime, nm)})
    for m in _LINK_RE.finditer(show_text):
        url, mime = m.group(1).strip(), m.group(2).strip()
        attachments.append({"name": os.path.basename(url) or "link", "mime": mime,
                            "size": None, "url": url, "rel": url.split("/a2a/")[-1] if "/a2a/" in url else url,
                            "image": _is_img(mime, url)})

    for a in arts:
        for pp in (a.get("parts") or []):
            if pp.get("kind") == "file":
                f = pp.get("file") or {}
                uri = f.get("uri") or ""
                fn = os.path.basename(uri) if uri else ""
                mime = f.get("mimeType") or ""
                files.append({"name": f.get("name") or fn or "file", "mime": mime,
                              "url": uri, "rel": "files/" + fn if fn else "",
                              "image": _is_img(mime, f.get("name") or fn), "artifactId": a.get("artifactId")})

    route = "server"
    try:
        route = r["route"] or "server"
    except Exception:
        pass
    try:
        tc = thread_count if thread_count is not None else 1
    except Exception:
        tc = 1
    eff_state = r["state"]
    try:
        if eff_state == "submitted" and (r["claimed_by"] or "").strip():
            eff_state = "working"   # 已被执行端领取 → 展示为执行中
    except Exception:
        pass
    return {
        "id": r["id"],
        "state": eff_state,
        "db_state": r["state"],
        "route": route,
        "title": (r["title"] if "title" in r.keys() else "") or "",
        "context_id": r["context_id"] or "",
        "thread_count": tc,
        "text": show_text,
        "exec_text": r["text"] or "",
        "output": out,
        "status_text": r["status_text"] or "",
        "error": r["error"] or "",
        "remote": r["remote"] or "",
        "claimed_by": r["claimed_by"] or "",
        "created": r["created"] or 0,
        "updated": r["updated"] or 0,
        "metadata": md,
        "artifacts": arts,
        "attachments": attachments,
        "files": files,
        "final": bool(tj.get("final")),
        "status": tj.get("status"),
    }


SHARE_PAGE_TMPL = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>会话分享 · Amoo</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b0d12;color:#e6e8ee;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-size:14px}
a{color:#7fb6ff;text-decoration:none;border-bottom:1px solid rgba(127,182,255,.3)}
.wrap{max-width:860px;margin:0 auto;padding:28px 18px 40px}
.ttl{font-size:20px;color:#e9f0fd;line-height:1.5;margin:0 0 8px;word-break:break-word}
.sub{font-size:12.5px;color:#6f788c;margin-bottom:18px}
.turn{border:1px solid #1d2432;border-radius:12px;padding:13px 16px;margin-bottom:12px;background:#0d1117}
.turn-h{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12px;color:#7b8497}
.turn-no{color:#8db8ff}
.turn-h .sp{flex:1}
.who-lbl{display:inline-block;font-size:11px;color:#8b93a7;background:#161c26;border:1px solid #232b39;border-radius:5px;padding:1px 7px;margin-bottom:5px}
.box{background:#0c1017;border:1px solid #1b2330;border-radius:10px;padding:14px 18px;font-size:13.8px;color:#ccd4e2;line-height:1.85}
.turn-u .box{background:#0f141c;border-color:#1c2432;padding:12px 16px}
p{margin:0 0 12px;line-height:1.85}
p:last-child{margin-bottom:0}
h1,h2,h3,h4{font-weight:400;letter-spacing:.3px;line-height:1.5;color:#e6edf9;margin:22px 0 10px}
h1{font-size:17.5px;padding-bottom:8px;border-bottom:1px solid #1e2735}
h2{font-size:15.5px;padding-left:11px;position:relative;color:#dbe7fb}
h2::before{content:'';position:absolute;left:0;top:5px;bottom:5px;width:3px;border-radius:3px;background:linear-gradient(180deg,#4f8ff7,#3b6fd6)}
h3{font-size:14.5px;color:#a9c6f5}
h4{font-size:13.5px;color:#8fa0bb}
strong{font-weight:400;color:#f0c674}
em{color:#b9c6dd}
ul,ol{margin:8px 0 12px;padding-left:20px}
li{margin:4px 0;line-height:1.82}
li::marker{color:#54739e}
code{background:#161d29;padding:1.5px 6px;border-radius:5px;font-family:ui-monospace,Consolas,monospace;font-size:12.5px;color:#93c5fd}
pre.md-code{background:#080c12;border:1px solid #1c2534;border-radius:10px;padding:12px 14px;overflow:auto;margin:10px 0 14px}
pre.md-code code{background:none;padding:0;color:#bfcbdd;font-size:12.5px;line-height:1.65}
blockquote{margin:10px 0 14px;padding:8px 14px;border-left:3px solid #2f4b72;color:#9fb0c8;background:#0b1017;border-radius:0 8px 8px 0}
hr{border:0;border-top:1px solid #1e2735;margin:18px 0}
img{max-width:100%;border-radius:9px;margin:8px 0}
table{border-collapse:collapse;font-size:13px;width:100%}
th,td{border-bottom:1px solid #1c2432;padding:8px 12px;text-align:left}
th{background:#111823;color:#9fb3d1}
.md-table{overflow:auto;margin:10px 0 14px;border-radius:9px;border:1px solid #1e2735}
.thumbs{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
.thumb{border:1px solid #262d3b;border-radius:9px;overflow:hidden;background:#0d1117;max-width:220px}
.thumb img{display:block;max-width:220px;max-height:160px;object-fit:contain;background:#000;margin:0;border-radius:0}
.thumb .cap{font-size:11px;color:#8891a5;padding:5px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.foot{margin-top:26px;text-align:center;font-size:12px;color:#4f5768}
.empty{color:#5f6879;font-size:13px;padding:20px 0}
.mermaid-box{margin:10px 0 14px;padding:12px;background:#0b1017;border:1px solid #1b2330;border-radius:10px;overflow:auto}
.mermaid-box .mermaid{display:flex;justify-content:center}
.mermaid-box svg{max-width:100%;height:auto}
.drawio-box{margin:10px 0 14px;overflow:auto}
.drawio-box svg{display:block;margin:0 auto;background:#0b1017;border:1px solid #1b2330;border-radius:10px}
</style>
</head>
<body>
<div class="wrap">
  <h1 class="ttl" id="ttl">加载中…</h1>
  <div class="sub" id="sub"></div>
  <div id="body"><div class="empty">加载中…</div></div>
  <div class="foot">由 Amoo A2A 分享 · 只读页面</div>
</div>
<script>
var SID = "__SID__";
var BASE = __BASE__;
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function mdInline(t){
  t = t.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  t = t.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return t;
}
function drawioStyleVal(style, key){
  var m = new RegExp('(?:^|;)' + key + '=([^;]*)').exec(style || '');
  return m ? m[1] : '';
}
function drawioIsLight(c){
  var s = String(c == null ? '' : c).trim().toLowerCase();
  if(/^(white|lightgray|lightgrey|ivory|beige|snow|yellow|orange|lime|cyan|pink)$/.test(s)) return true;
  var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
  if(!m){
    var rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(s);
    if(rgb) return (0.299 * +rgb[1] + 0.587 * +rgb[2] + 0.114 * +rgb[3]) > 140;
    return false;
  }
  var h = m[1];
  if(h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 140;
}
function drawioWrap(line, maxChars){
  if(line.length <= maxChars) return [line];
  var tokens = line.match(/[A-Za-z0-9_\-./:#?=&%+]+|\s+|[^\s]/g) || [line];
  var out = [], cur = '';
  tokens.forEach(function(tk){
    if(!cur){ if(/^\s+$/.test(tk)) return; cur = tk; return; }
    if((cur + tk).length > maxChars && !/^\s+$/.test(tk)){ out.push(cur.trim()); cur = tk; }
    else cur += tk;
  });
  if(cur.trim()) out.push(cur.trim());
  return out.length ? out : [line];
}
function drawioTextLines(v, maxChars){
  var s = String(v == null ? '' : v);
  s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '');
  s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  var out = [];
  s.split('\n').forEach(function(line){
    line = line.trim();
    if(!line) return;
    drawioWrap(line, maxChars).forEach(function(p){ out.push(p); });
  });
  return out;
}
function drawioToSvg(src){
  try{
    var doc = new DOMParser().parseFromString(src, 'text/xml');
    if(doc.getElementsByTagName('parsererror').length) return '';
    var models = doc.getElementsByTagName('mxGraphModel');
    if(!models.length) return '';
    var cells = Array.prototype.slice.call(models[0].getElementsByTagName('mxCell'));
    var verts = {}, vlist = [], edges = [];
    var minX = 1e9, minY = 1e9, maxX = 0, maxY = 0;
    cells.forEach(function(c){
      var style = c.getAttribute('style') || '';
      var g = c.getElementsByTagName('mxGeometry')[0];
      if(c.getAttribute('vertex') === '1' && g){
        if(g.getAttribute('relative') === '1') return;
        var w0 = parseFloat(g.getAttribute('width') || '0') || 0;
        if(/edgeLabel/.test(style) && !(w0 > 0)) return;
        if(/text;/.test(style) && !(w0 > 0)) return;
        var x = parseFloat(g.getAttribute('x') || '0') || 0;
        var y = parseFloat(g.getAttribute('y') || '0') || 0;
        var w = w0;
        var h = parseFloat(g.getAttribute('height') || '0') || 0;
        var v = {id: c.getAttribute('id'), x: x, y: y, w: w, h: h, style: style, value: c.getAttribute('value') || ''};
        verts[v.id] = v; vlist.push(v);
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
      } else if(c.getAttribute('edge') === '1'){
        edges.push(c);
      }
    });
    if(!vlist.length) return '';
    var pad = 24;
    var vb = [Math.round(minX - pad), Math.round(minY - pad), Math.round((maxX - minX) + pad * 2), Math.round((maxY - minY) + pad * 2)];
    var parts = [];
    parts.push('<svg class="drawio-svg" xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.join(' ') + '" style="max-width:100%;height:auto">');
    parts.push('<defs><marker id="drawio-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#7f9cc4"></path></marker></defs>');
    edges.forEach(function(c){
      var s = verts[c.getAttribute('source')], t = verts[c.getAttribute('target')];
      if(!s || !t) return;
      var pts = [[s.x + s.w / 2, s.y + s.h / 2], [t.x + t.w / 2, t.y + t.h / 2]];
      var g = c.getElementsByTagName('mxGeometry')[0];
      if(g){
        var arr = g.getElementsByTagName('Array');
        if(arr.length){
          var p = Array.prototype.slice.call(arr[0].getElementsByTagName('mxPoint')).map(function(pt){
            return [parseFloat(pt.getAttribute('x') || '0'), parseFloat(pt.getAttribute('y') || '0')];
          });
          if(p.length) pts = [pts[0]].concat(p, [pts[1]]);
        }
      }
      var d = 'M' + pts[0][0] + ',' + pts[0][1] + pts.slice(1).map(function(q){ return ' L' + q[0] + ',' + q[1]; }).join('');
      parts.push('<path d="' + d + '" fill="none" stroke="#7f9cc4" stroke-width="1.5" marker-end="url(#drawio-arrow)"></path>');
      var lbl = drawioTextLines(c.getAttribute('value'), 16);
      if(lbl.length){
        var mid = pts[Math.floor(pts.length / 2)];
        parts.push('<text x="' + mid[0] + '" y="' + (mid[1] - 8) + '" fill="#9fb3d1" font-size="12" text-anchor="middle">' + esc(lbl[0]) + '</text>');
      }
    });
    vlist.forEach(function(v){
      var fillRaw = drawioStyleVal(v.style, 'fillColor');
      var strokeRaw = drawioStyleVal(v.style, 'strokeColor');
      var fontRaw = drawioStyleVal(v.style, 'fontColor');
      var fill = fillRaw, stroke = strokeRaw, fontColor = fontRaw;
      if(!fill || fill === 'none' || fill === 'default'){
        fill = 'transparent';
        if(!stroke || stroke === 'default') stroke = '#41536e';
        if(!fontColor || fontColor === 'default') fontColor = '#dbe4f5';
      } else if(drawioIsLight(fill)){
        if(!stroke || stroke === 'default') stroke = '#4b6a8f';
        if(!fontColor || fontColor === 'default') fontColor = '#16202e';
      } else {
        if(!stroke || stroke === 'default') stroke = '#7493bb';
        if(!fontColor || fontColor === 'default') fontColor = '#e8ecf5';
      }
      var fs = parseFloat(drawioStyleVal(v.style, 'fontSize') || '13') || 13;
      var geom;
      if(/rhombus/.test(v.style)) geom = '<polygon points="' + (v.x + v.w / 2) + ',' + v.y + ' ' + (v.x + v.w) + ',' + (v.y + v.h / 2) + ' ' + (v.x + v.w / 2) + ',' + (v.y + v.h) + ' ' + v.x + ',' + (v.y + v.h / 2) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"></polygon>';
      else if(/ellipse/.test(v.style)) geom = '<ellipse cx="' + (v.x + v.w / 2) + '" cy="' + (v.y + v.h / 2) + '" rx="' + (v.w / 2) + '" ry="' + (v.h / 2) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"></ellipse>';
      else {
        var rx = /rounded=1/.test(v.style) ? 8 : 2;
        geom = '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.w + '" height="' + v.h + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"></rect>';
      }
      parts.push(geom);
      var maxc = Math.max(4, Math.floor((v.w - 10) / (fs * 0.95)));
      var lines = drawioTextLines(v.value, maxc);
      if(lines.length){
        var lh = fs + 4;
        var y0 = v.y + v.h / 2 - ((lines.length - 1) * lh) / 2 + fs * 0.35;
        lines.forEach(function(t, i2){
          parts.push('<text x="' + (v.x + v.w / 2) + '" y="' + (y0 + i2 * lh) + '" fill="' + fontColor + '" font-size="' + fs + '" text-anchor="middle">' + esc(t) + '</text>');
        });
      }
    });
    parts.push('</svg>');
    return '<div class="drawio-box">' + parts.join('') + '</div>';
  }catch(e){ return ''; }
}


var _mermaidLoading = null;
function ensureMermaid(){
  if(window.mermaid) return Promise.resolve(window.mermaid);
  if(_mermaidLoading) return _mermaidLoading;
  _mermaidLoading = new Promise(function(resolve){
    try{
      var s = document.createElement('script');
      s.src = BASE + 'mermaid.min.js';
      s.onload = function(){
        try{
          if(window.mermaid && window.mermaid.initialize){
            window.mermaid.initialize({startOnLoad: false, theme: 'dark', securityLevel: 'loose', fontFamily: 'inherit'});
          }
        }catch(e){}
        resolve(window.mermaid || null);
      };
      s.onerror = function(){ resolve(null); };
      document.head.appendChild(s);
    }catch(e){ resolve(null); }
  });
  return _mermaidLoading;
}
function mermaidDecode(t){
  return String(t).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
}
function mermaidFixStateIds(t){
  if(!/^\s*stateDiagram/.test(t)) return t;
  var lines = t.split('\n'), alias = {}, n = 0, out = [];
  for(var i=0;i<lines.length;i++){
    var line = lines[i], idx = line.indexOf(':');
    if(/^\s*stateDiagram/i.test(line)){ out.push(line); continue; }
    var head = idx >= 0 ? line.slice(0, idx) : line;
    var tail = idx >= 0 ? line.slice(idx) : '';
    head = head.replace(/[A-Za-z0-9_]+(?:[-./][A-Za-z0-9_]+)+/g, function(mm){
      if(/^(note|state|direction|classDef|class|style|end)$/.test(mm) || /^stateDiagram/i.test(mm)) return mm;
      if(!alias[mm]){ n++; alias[mm] = 'st' + n + '_' + mm.replace(/[^A-Za-z0-9_]/g, '_'); }
      return alias[mm];
    });
    out.push(head + tail);
  }
  var decls = [];
  Object.keys(alias).forEach(function(k){ decls.push('  state "' + k + '" as ' + alias[k]); });
  if(decls.length) out.splice(1, 0, decls.join('\n'));
  return out.join('\n');
}
var _mmSeq = 0;
var mRenderQueue = Promise.resolve();
function mermaidFailureFallback(node){
  var raw = node.getAttribute('data-mermaid-src') || node.textContent || '';
  var box = node.parentNode;
  var pre = document.createElement('pre');
  pre.className = 'md-code';
  var code = document.createElement('code');
  code.textContent = raw;
  pre.appendChild(code);
  if(box && box.classList && box.classList.contains('mermaid-box') && box.parentNode) box.parentNode.replaceChild(pre, box);
  else if(node.parentNode) node.parentNode.replaceChild(pre, node);
}
var _mmStrayTimer = null;
function mmCleanup(id, keep){
  try{
    var e = document.getElementById('d' + id);
    if(e && e.parentNode) e.parentNode.removeChild(e);
  }catch(e){}
  if(keep) return;
  try{
    var els = document.querySelectorAll('svg[aria-roledescription="error"]');
    for(var i=0;i<els.length;i++){
      var n = els[i];
      if(n.closest && !n.closest('.mermaid-box') && n.parentNode) n.parentNode.removeChild(n);
    }
  }catch(e){}
}
function mmSweepStray(){
  try{
    var nodes = document.querySelectorAll('body > div[id^="dmm"]');
    for(var i=0;i<nodes.length;i++){ nodes[i].parentNode.removeChild(nodes[i]); }
    var errs = document.querySelectorAll('svg[aria-roledescription="error"]');
    for(var j=0;j<errs.length;j++){
      var s = errs[j];
      if(s.closest && !s.closest('.mermaid-box') && s.parentNode) s.parentNode.removeChild(s);
    }
  }catch(e){}
  var errs2 = document.querySelectorAll('.mermaid') ;
  for(var k=0;k<errs2.length;k++){
    var n2 = errs2[k];
    if(!n2.querySelector('svg') && /Parse error|Expecting '/.test(n2.textContent||'')) mermaidFailureFallback(n2);
  }
}
function renderMermaidNode(node, m){
  var raw = node.getAttribute('data-mermaid-src') || '';
  var base = mermaidDecode(raw);
  var fixed = mermaidFixStateIds(base);
  var variants = (fixed !== base) ? [fixed, base] : [base];
  var chain = Promise.resolve(false);
  variants.forEach(function(txt){
    chain = chain.then(function(done){
      if(done) return true;
      var id = 'mm' + (++_mmSeq) + '_' + Date.now();
      var job = function(){ return m.render(id, txt); };
      return (mRenderQueue = mRenderQueue.then(job, job)).then(function(res){
        var svg = (res && (res.svg || (typeof res === 'string' ? res : ''))) || '';
        try{
          var svgBad = !svg || /Syntax error in text/i.test(svg) || /Parse error on line/i.test(svg);
          if(svgBad) throw new Error('bad svg');
          node.innerHTML = svg;
          try{ if(res && typeof res.bindFunctions === 'function') res.bindFunctions(node); }catch(e){}
          return true;
        }finally{ mmCleanup(id); }
      }).catch(function(){ mmCleanup(id); return false; });
    });
  });
  return chain.then(function(ok){
    if(!ok) mermaidFailureFallback(node);
    clearTimeout(_mmStrayTimer);
    _mmStrayTimer = setTimeout(mmSweepStray, 500);
  });
}
function renderDiagrams(root){
  if(!root) return;
  var all = root.querySelectorAll('.mermaid');
  if(!all.length) return;
  var nodes = Array.prototype.slice.call(all).filter(function(n){ return !n.getAttribute('data-mermaid-done'); });
  if(!nodes.length) return;
  nodes.forEach(function(n){
    n.setAttribute('data-mermaid-done', '1');
    if(!n.getAttribute('data-mermaid-src')) n.setAttribute('data-mermaid-src', n.textContent || '');
  });
  ensureMermaid().then(function(m){
    if(!m || typeof m.render !== 'function'){ nodes.forEach(mermaidFailureFallback); return; }
    nodes.forEach(function(n){ try{ renderMermaidNode(n, m); }catch(e){ mermaidFailureFallback(n); } });
  });
}

function mdToHtml(src){
  var lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
  var out = [], para = [], i = 0;
  function flush(){ if(!para.length) return; out.push('<p>' + para.map(function(l){ return mdInline(esc(l)); }).join('<br>') + '</p>'); para = []; }
  function cells(l){ return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function(x){ return x.trim(); }); }
  while(i < lines.length){
    var ln = lines[i];
    if(/^\s*```/.test(ln)){
      flush();
      var lang = ln.replace(/^\s*```/, '').trim().toLowerCase();
      var buf = []; i++;
      while(i < lines.length && !/^\s*```/.test(lines[i])){ buf.push(lines[i]); i++; }
      i++;
      var codeTxt = buf.join('\n');
      if(lang === 'mermaid'){
        out.push('<div class="mermaid-box"><div class="mermaid">' + esc(codeTxt) + '</div></div>'); continue;
      }
      if(lang === 'drawio' || lang === 'xml' || /^\s*<mx(file|GraphModel)/.test(codeTxt)){
        var dsvg = drawioToSvg(codeTxt);
        if(dsvg){ out.push(dsvg); continue; }
      }
      out.push('<pre class="md-code"><code>' + esc(codeTxt) + '</code></pre>'); continue;
    }
    var hm = ln.match(/^\s*(#{1,6})\s+(.*?)\s*#*\s*$/);
    if(hm){ flush(); var lv = Math.min(4, hm[1].length); out.push('<h' + lv + '>' + mdInline(esc(hm[2])) + '</h' + lv + '>'); i++; continue; }
    if(/^\s*([-*_])\s*(\1\s*){2,}$/.test(ln)){ flush(); out.push('<hr>'); i++; continue; }
    if(ln.indexOf('|') >= 0 && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i+1])){
      flush(); var head = cells(ln); i += 2; var rows = [];
      while(i < lines.length && lines[i].indexOf('|') >= 0 && lines[i].trim()){ rows.push(cells(lines[i])); i++; }
      out.push('<div class="md-table"><table><thead><tr>' + head.map(function(c){ return '<th>' + mdInline(esc(c)) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function(r){ return '<tr>' + r.map(function(c){ return '<td>' + mdInline(esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>');
      continue;
    }
    if(/^\s*>\s?/.test(ln)){
      flush(); var q = [];
      while(i < lines.length && /^\s*>\s?/.test(lines[i])){ q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      out.push('<blockquote>' + mdToHtml(q.join('\n')) + '</blockquote>'); continue;
    }
    if(/^\s*(?:[-*+]|[·•]|\d+[.、)])\s+/.test(ln)){
      flush(); var ordered = /^\s*\d/.test(ln), items = [];
      while(i < lines.length){
        var m = lines[i].match(/^\s*(?:[-*+]|[·•]|\d+[.、)])\s+(.*)$/);
        if(!m) break;
        var it = m[1]; i++;
        while(i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*(?:[-*+]|[·•]|\d+[.、)])\s+/.test(lines[i])){ it += ' ' + lines[i].trim(); i++; }
        items.push('<li>' + mdInline(esc(it)) + '</li>');
      }
      out.push('<' + (ordered ? 'ol' : 'ul') + '>' + items.join('') + '</' + (ordered ? 'ol' : 'ul') + '>'); continue;
    }
    if(!ln.trim()){ flush(); i++; continue; }
    para.push(ln); i++;
  }
  flush(); return out.join('');
}
function pad(n){ return n < 10 ? '0' + n : '' + n; }
function fmtTime(ms){ if(!ms) return '—'; var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function thumbs(list){
  var imgs = (list || []).filter(function(f){ return f.image && f.rel; });
  if(!imgs.length) return '';
  return '<div class="thumbs">' + imgs.map(function(f){
    return '<div class="thumb"><img src="' + esc(BASE + f.rel.replace(/^\/+/, '')) + '" alt="' + esc(f.name || '') + '" loading="lazy"><div class="cap">' + esc(f.name || '') + '</div></div>';
  }).join('') + '</div>';
}
function clean(t){ return (t || '').replace(/本地路径\s+\/opt\/amoo-a2a\/files\/\S+/g, '').replace(/[ \t]+$/gm, ''); }
function render(d){
  document.title = (d.title || '会话分享') + ' · Amoo';
  var ttlEl = document.getElementById('ttl');
  if(d.title){ ttlEl.textContent = d.title; ttlEl.style.display = ''; }
  else { ttlEl.style.display = 'none'; }
  var subEl = document.getElementById('sub');
  if(d.kind === 'turn'){ subEl.style.display = 'none'; }
  else { subEl.textContent = '共 ' + d.count + ' 轮 · ' + fmtTime(d.created); }
  var h = (d.items || []).map(function(t, i){
    var o = '';
    if(t.error){ o = '<div class="box" style="border-color:#4a2222;color:#f2a0a0">' + esc(t.error) + '</div>'; }
    else if((t.output || '').length){ o = '<div class="box md">' + mdToHtml(t.output) + '</div>' + thumbs(t.files); }
    else if(!t.final){ o = '<div class="empty">等待执行中…</div>'; }
    var u = (d.kind === 'turn') ? '' : ('<div class="turn-u"><span class="who-lbl">你</span><div class="box md">' + mdToHtml(clean(t.text) || '（空）') + '</div>' + thumbs(t.attachments) + '</div>');
    var hd = (d.kind === 'turn') ? '' : ('<div class="turn-h"><span class="turn-no">第 ' + (i+1) + ' 轮</span><span>' + fmtTime(t.created) + '</span><span class="sp"></span></div>');
    return '<div class="turn">' +
      hd +
      u +
      (o ? (d.kind === 'turn' ? o : '<div style="margin-top:10px"><span class="who-lbl">Amoo</span>' + o + '</div>') : '') +
      '</div>';
  }).join('');
  document.getElementById('body').innerHTML = h || '<div class="empty">暂无内容</div>';
  renderDiagrams(document.getElementById('body'));
}
fetch(BASE + 's/' + encodeURIComponent(SID) + '.json').then(function(r){
  if(!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}).then(render).catch(function(e){
  document.getElementById('ttl').textContent = '分享不存在或已失效';
  document.getElementById('body').innerHTML = '<div class="empty">' + esc(e.message) + '</div>';
});
</script>
</body>
</html>"""


def share_payload(c, sid):
    row = c.execute("SELECT * FROM shares WHERE share_id=?", (sid,)).fetchone()
    if not row:
        return None
    tid_only = ""
    try:
        tid_only = row["task_id"] or ""
    except Exception:
        tid_only = ""
    if tid_only:
        # 单轮分享：只给这一轮，不带标题
        r1 = c.execute("SELECT * FROM tasks WHERE id=?", (tid_only,)).fetchone()
        rows = [r1] if r1 else []
        items = [admin_task(x, 1) for x in rows]
        pub = []
        for it in items:
            # 单轮分享只给这一轮的回答：不带提问原文、不带提问附件、不带标题
            pub.append({k: it.get(k) for k in ("id", "state", "output", "error",
                                               "status_text", "created", "updated", "final",
                                               "files")})
            pub[-1]["title"] = ""
            pub[-1]["text"] = ""
            pub[-1]["attachments"] = []
        return {"share_id": sid, "kind": "turn", "title": "", "count": len(pub),
                "created": row["created"], "items": pub}
    cid = row["context_id"] or ""
    rows = c.execute("SELECT * FROM tasks WHERE COALESCE(context_id,'')=? ORDER BY created ASC, id ASC", (cid,)).fetchall()
    items = [admin_task(x, len(rows)) for x in rows]
    pub = []
    for it in items:
        pub.append({k: it.get(k) for k in ("id", "state", "title", "text", "output", "error",
                                           "status_text", "created", "updated", "final",
                                           "attachments", "files", "thread_count")})
    title = ""
    for x in pub:
        if x.get("title"):
            title = x["title"]
            break
    return {"share_id": sid, "kind": "thread", "title": title, "count": len(pub),
            "created": row["created"], "items": pub}


class Handler(BaseHTTPRequestHandler):
    server_version = "amoo-a2a/" + VERSION
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        sys_stderr("[%s] %s" % (self.address_string(), fmt % args))

    # ---------- helpers ----------
    def _send(self, code, obj, ctype="application/json"):
        body = json.dumps(obj, ensure_ascii=False).encode() if not isinstance(obj, bytes) else obj
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if ctype in ("application/json", "text/html"):
            self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _rpc_err(self, rid, code, msg, data=None):
        err = {"code": code, "message": msg}
        if data:
            err["data"] = data
        self._send(200, {"jsonrpc": "2.0", "id": rid, "error": err})

    def _authorized(self):
        h = self.headers.get("Authorization", "")
        if not h.startswith("Bearer "):
            return None
        tok = h[7:].strip()
        keys = load_keys()
        for name, k in keys.items():
            if k and tok == k:
                return name
        return None

    def _path(self):
        p = urlparse(self.path).path
        if p.startswith("/a2a/"):
            p = p[4:]
        elif p == "/a2a":
            p = "/"
        return p

    # ---------- routes ----------
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "authorization,content-type")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        p = self._path()
        q = parse_qs(urlparse(self.path).query)

        if p in ("/healthz", "/health"):
            return self._send(200, {"ok": True, "ts": now_ms()})

        if p in ("/app.apk", "/app/A2AWorker.apk"):
            import os as _os
            fp = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "A2AWorker.apk")
            if not _os.path.exists(fp):
                return self._send(404, {"error": "apk_not_built"})
            data = open(fp, "rb").read()
            self.send_response(200)
            self.send_header("Content-Type", "application/vnd.android.package-archive")
            self.send_header("Content-Disposition", "attachment; filename=A2AWorker.apk")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return

        if p in ("/.well-known/agent-card.json", "/agent-card.json", "/.well-known/agent.json"):
            return self._send(200, agent_card(), "application/json")

        if p == "/ui":
            key = (q.get("key") or [""])[0]
            who = match_key(key)
            if not who:
                return self._send(200, PAGE % ('<h2>需要密钥</h2><p class=sub>把 ?key=你的key 加到地址后面再打开。</p>'), "text/html")
            form = ('<h2>Amoo A2A</h2><p class=sub>以 %s 身份提交任务，提交后由本机 Amoo 执行。</p>'
                    '<form action="/a2a/send" method="get">'
                    '<input type="hidden" name="key" value="%s">'
                    '<textarea name="text" placeholder="想让它做什么？例如：明天上海天气怎么样" required></textarea>'
                    '<button type="submit">提交</button></form>') % (who, key)
            return self._send(200, PAGE % form, "text/html")

        if p == "/send":
            key = (q.get("key") or [""])[0]
            text = (q.get("text") or [""])[0].strip()
            who = match_key(key)
            if not who:
                return self._send(200, PAGE % ('<h2>密钥无效</h2>'), "text/html")
            if not text:
                return self._send(200, PAGE % ('<h2>任务为空</h2>'), "text/html")
            mid = (q.get("id") or ["ui-" + uuid.uuid4().hex])[0]
            r = create_task(text, mid, who)
            link = "/a2a/get?id=%s&key=%s" % (r["id"], key)
            body = ('<h2>已提交</h2><p class=sub>任务 %s，状态 %s。执行端每小时拉取一次，完成后点下面链接查看。</p>'
                    '<div class=card><a href="%s">查看结果</a></div>'
                    '<meta http-equiv="refresh" content="15;url=%s">') % (r["id"], r["state"], link, link)
            return self._send(200, PAGE % body, "text/html")

        if p == "/get":
            key = (q.get("key") or [""])[0]
            tids = (q.get("id") or [""])[0]
            if not match_key(key):
                return self._send(200, PAGE % ('<h2>密钥无效</h2>'), "text/html")
            with db() as c:
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tids,)).fetchone()
            if not r:
                return self._send(200, PAGE % ('<h2>任务不存在</h2>'), "text/html")
            tj = task_json(r)
            out = text_of_task(r)
            refresh = "" if tj.get("final") else '<meta http-equiv="refresh" content="10">'
            body = ('<h2>%s</h2><p class=sub>状态 <b>%s</b>%s</p>'
                    '<div class=card><div class=mono style="color:#8b93a7">%s</div><pre>%s</pre></div>%s') % (
                r["id"], r["state"], "" if tj.get("final") else "（执行中，页面自动刷新）",
                r["text"] or "", (out or "暂无输出"), refresh)
            return self._send(200, PAGE % body, "text/html")

        if p in ("/", "", "/ui", "/index.html"):
            try:
                with open(os.path.join(DATA_DIR, "public", "index.html"), "rb") as f:
                    page = f.read()
            except Exception:
                page = b"<h2>index.html missing</h2>"
            return self._send(200, page, "text/html")

        if p.startswith("/files/"):
            fn = os.path.basename(p)
            fp = os.path.join(FILES_DIR, fn)
            if not os.path.exists(fp):
                return self._send(404, {"error": "file_not_found"})
            data = open(fp, "rb").read()
            ctype = "application/octet-stream"
            for k, v in ((".png", "image/png"), (".jpg", "image/jpeg"), (".webp", "image/webp"),
                         (".mp4", "video/mp4"), (".mp3", "audio/mpeg"), (".pdf", "application/pdf")):
                if fn.endswith(k):
                    ctype = v
                    break
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=86400")
            self.end_headers()
            self.wfile.write(data)
            return

        if p == "/mermaid.min.js":
            import os as _os
            fp = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "public", "mermaid.min.js")
            if not _os.path.exists(fp):
                return self._send(404, {"error": "mermaid_not_found"})
            ae = (self.headers.get("Accept-Encoding") or "")
            gz = fp + ".gz"
            use_gz = ("gzip" in ae.lower()) and _os.path.exists(gz)
            data = open(gz if use_gz else fp, "rb").read()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            if use_gz:
                self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=604800")
            self.end_headers()
            self.wfile.write(data)
            return

        if p in ("/install.sh", "/amoo.py"):
            f = os.path.join(DATA_DIR, "public") + p
            if os.path.exists(f):
                with open(f, "rb") as fh:
                    data = fh.read()
                return self._send(200, data, "text/x-shellscript" if p.endswith(".sh") else "text/x-python")
            return self._send(404, {"error": "not_found"})

        # ---- 公开分享页（只读，不需要密钥；其它 /a2a 接口仍需鉴权）----
        if p.startswith("/s/"):
            rest = p[3:].strip("/")
            if rest.endswith(".json"):
                sid = rest[:-5]
                with db() as c:
                    d = share_payload(c, sid)
                if not d:
                    return self._send(404, {"error": "share_not_found"})
                return self._send(200, d)
            sid = rest.split("/")[0]
            with db() as c:
                ok = c.execute("SELECT 1 FROM shares WHERE share_id=?", (sid,)).fetchone()
            if not ok or not sid:
                return self._send(404, PAGE % ('<h2>分享不存在</h2><p class=sub>链接可能已失效。</p>'), "text/html")
            proto = (self.headers.get("X-Forwarded-Proto") or "http").split(",")[0].strip() or "http"
            base = "%s://%s/a2a/" % (proto, self.headers.get("Host") or "localhost")
            html = SHARE_PAGE_TMPL.replace("__SID__", sid).replace("__BASE__", json.dumps(base))
            return self._send(200, html.encode("utf-8"), "text/html")

        who = self._authorized()
        if not who:
            return self._send(401, {"error": "unauthorized", "hint": "Authorization: Bearer <key>"})

        if p == "/stats":
            with db() as c:
                rows = c.execute("SELECT CASE WHEN state='submitted' AND COALESCE(claimed_by,'')<>'' THEN 'working' ELSE state END state, COUNT(*) n FROM tasks GROUP BY 1").fetchall()
                return self._send(200, {"by_state": {r["state"]: r["n"] for r in rows}})

        if p == "/queue/pending":
            worker = (q.get("worker") or ["unknown"])[0]
            route = (q.get("route") or ["server"])[0]
            if route not in ("server", "device"):
                route = "server"
            n = int((q.get("max") or ["5"])[0])
            with LOCK, db() as c:
                lease_cut = now_ms() - 120000
                rows = c.execute(
                    "SELECT * FROM tasks WHERE state='submitted' AND COALESCE(route,'server')=? AND (claimed_by IS NULL OR (claimed_by=? AND COALESCE(updated,0)<?)) ORDER BY created LIMIT ?",
                    (route, worker, lease_cut, n)).fetchall()
                for r in rows:
                    c.execute("UPDATE tasks SET claimed_by=?, updated=? WHERE id=?", (worker, now_ms(), r["id"]))
                return self._send(200, {"tasks": [task_json(r) | {"text": r["text"], "metadata": json.loads(r["metadata"]) if r["metadata"] else None} for r in rows]})

        if p in ("/admin/tasks", "/tasks/list"):
            qs = (q.get("q") or [""])[0].strip().lower()
            st = (q.get("state") or ["all"])[0]
            rt = (q.get("route") or ["all"])[0]
            try:
                limit = max(1, min(200, int((q.get("limit") or ["30"])[0])))
            except Exception:
                limit = 30
            try:
                offset = max(0, int((q.get("offset") or ["0"])[0]))
            except Exception:
                offset = 0
            where, args = [], []
            if st and st != "all":
                ss = [x for x in st.split(",") if x]
                if ss:
                    where.append("state IN (%s)" % ",".join("?" * len(ss)))
                    args += ss
            if rt in ("server", "device"):
                where.append("COALESCE(route,'server')=?")
                args.append(rt)
            if qs:
                where.append("(lower(COALESCE(text,'')) LIKE ? OR lower(COALESCE(status_text,'')) LIKE ? OR lower(COALESCE(artifacts,'')) LIKE ? OR lower(id) LIKE ?)")
                args += ["%" + qs + "%"] * 4
            w = (" WHERE " + " AND ".join(where)) if where else ""
            with db() as c:
                total = c.execute("SELECT COUNT(*) n FROM tasks" + w, args).fetchone()["n"]
                rows = c.execute("SELECT * FROM tasks" + w + " ORDER BY created DESC, id DESC LIMIT ? OFFSET ?",
                                 args + [limit, offset]).fetchall()
                stats = {x["state"]: x["n"] for x in c.execute("SELECT CASE WHEN state='submitted' AND COALESCE(claimed_by,'')<>'' THEN 'working' ELSE state END state, COUNT(*) n FROM tasks GROUP BY 1").fetchall()}
                total_all = c.execute("SELECT COUNT(*) n FROM tasks").fetchone()["n"]
                route_stats = {x["route"]: x["n"] for x in c.execute(
                    "SELECT COALESCE(route,'server') route, COUNT(*) n FROM tasks GROUP BY COALESCE(route,'server')")}
                recent24 = c.execute("SELECT COUNT(*) n FROM tasks WHERE created>=?",
                                     (now_ms() - 86400000,)).fetchone()["n"]
                tcnt = {}
                for x in c.execute("SELECT context_id, COUNT(*) n FROM tasks GROUP BY context_id"):
                    tcnt[x["context_id"] or ""] = x["n"]
                items = [admin_task(x, tcnt.get(x["context_id"] or "", 1)) for x in rows]
            return self._send(200, {"items": items, "total": total, "limit": limit, "offset": offset,
                                    "stats": stats, "total_all": total_all, "route_stats": route_stats,
                                    "recent24": recent24, "now": now_ms()})

        if p == "/admin/threads":
            # 按会话（context_id）合并后的列表：一段会话只占一行，取最新一轮作为代表
            qs = (q.get("q") or [""])[0].strip().lower()
            st = (q.get("state") or ["all"])[0]
            rt = (q.get("route") or ["all"])[0]
            try:
                limit = max(1, min(200, int((q.get("limit") or ["30"])[0])))
            except Exception:
                limit = 30
            try:
                offset = max(0, int((q.get("offset") or ["0"])[0]))
            except Exception:
                offset = 0
            states = [x for x in st.split(",") if x] if st and st != "all" else []
            with db() as c:
                rows = c.execute("SELECT * FROM tasks ORDER BY created DESC, id DESC").fetchall()
                stats = {x["state"]: x["n"] for x in c.execute("SELECT CASE WHEN state='submitted' AND COALESCE(claimed_by,'')<>'' THEN 'working' ELSE state END state, COUNT(*) n FROM tasks GROUP BY 1").fetchall()}
                total_all = c.execute("SELECT COUNT(*) n FROM tasks").fetchone()["n"]
                route_stats = {x["route"]: x["n"] for x in c.execute(
                    "SELECT COALESCE(route,'server') route, COUNT(*) n FROM tasks GROUP BY COALESCE(route,'server')")}
                recent24 = c.execute("SELECT COUNT(*) n FROM tasks WHERE created>=?",
                                     (now_ms() - 86400000,)).fetchone()["n"]

            groups, order = {}, []
            for r in rows:
                gid = r["context_id"] or r["id"]
                g = groups.get(gid)
                if not g:
                    g = {"rep": r, "first": r, "count": 0, "match": False}
                    groups[gid] = g
                    order.append(gid)
                g["count"] += 1
                if (r["created"] or 0) < (g["first"]["created"] or 0):
                    g["first"] = r
                if qs and not g["match"]:
                    hay = ((r["text"] or "") + " " + (r["status_text"] or "") + " " + (r["artifacts"] or "") + " " + (r["id"] or "")).lower()
                    if qs in hay:
                        g["match"] = True

            def _state_of(r):
                return r["state"]

            picked = []
            for gid in order:
                g = groups[gid]
                rep = g["rep"]
                if states and rep["state"] not in states:
                    continue
                if rt in ("server", "device"):
                    try:
                        rr = rep["route"] or "server"
                    except Exception:
                        rr = "server"
                    if rr != rt:
                        continue
                if qs and not g["match"]:
                    continue
                picked.append(gid)

            total = len(picked)
            page = picked[offset:offset + limit]
            items = []
            for gid in page:
                g = groups[gid]
                it = admin_task(g["rep"], g["count"])
                try:
                    fmd = json.loads(g["first"]["metadata"]) if g["first"]["metadata"] else {}
                except Exception:
                    fmd = {}
                it["first_text"] = (fmd or {}).get("user_text") or g["first"]["text"] or ""
                it["first_created"] = g["first"]["created"] or 0
                it["last_created"] = g["rep"]["created"] or 0
                it["turn_count"] = g["count"]
                items.append(it)

            return self._send(200, {"items": items, "total": total, "limit": limit, "offset": offset,
                                    "stats": stats, "total_all": total_all, "route_stats": route_stats,
                                    "recent24": recent24, "now": now_ms()})

        if p == "/admin/thread":
            cid = (q.get("context_id") or [""])[0]
            tid = (q.get("id") or [""])[0]
            with db() as c:
                if not cid and tid:
                    rr = c.execute("SELECT context_id FROM tasks WHERE id=?", (tid,)).fetchone()
                    if rr:
                        cid = rr["context_id"] or ""
                rows2 = []
                if cid:
                    rows2 = c.execute("SELECT * FROM tasks WHERE COALESCE(context_id,'')=? ORDER BY created ASC, id ASC",
                                      (cid,)).fetchall()
                n = len(rows2)
                items2 = [admin_task(x, n) for x in rows2]
            return self._send(200, {"context_id": cid, "count": n, "items": items2})

        if p == "/admin/task":
            tid = (q.get("id") or [""])[0]
            with db() as c:
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
            if not r:
                return self._send(404, {"error": "task_not_found"})
            return self._send(200, {"item": admin_task(r), "now": now_ms()})

        if p == "/tasks":
            with db() as c:
                rows = c.execute("SELECT * FROM tasks ORDER BY created DESC LIMIT 50").fetchall()
                return self._send(200, {"tasks": [dict(r) for r in rows]})


        return self._send(404, {"error": "not_found", "path": p})

    def do_POST(self):
        p = self._path()
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw or b"{}")
        except Exception as e:
            preview = raw[:200].decode("utf-8", "replace")
            sys_stderr("bad_json from %s: %s | preview=%r" % (self.address_string(), e, preview))
            return self._send(400, {"error": "bad_json",
                                    "detail": str(e),
                                    "preview": preview,
                                    "hint": "请求体必须是合法 JSON；检查引号是否被 shell 吃掉、是否含中文引号或换行。建议用 --data @file 或官方 CLI。"})

        if p == "/enroll":
            name = (body.get("name") or "").strip()
            tok = body.get("token") or ""
            if not name or not re.match(r"^[A-Za-z0-9._-]{1,32}$", name):
                return self._send(400, {"error": "bad_name", "hint": "1-32 chars of [A-Za-z0-9._-]"})
            try:
                with open(os.path.join(DATA_DIR, "enroll_token")) as f:
                    expect = f.read().strip()
            except Exception:
                return self._send(500, {"error": "enroll_disabled"})
            if not secrets.compare_digest(tok, expect):
                return self._send(401, {"error": "invalid_enroll_token"})
            with LOCK:
                keys = load_keys()
                existing = keys.get(name)
                newkey = "ak_" + secrets.token_urlsafe(24)
                keys[name] = newkey
                with open(KEYS_PATH, "w") as f:
                    json.dump(keys, f, ensure_ascii=False, indent=2)
                os.chmod(KEYS_PATH, 0o600)
            sys_stderr("enroll: %s (%s)" % (name, "rotated" if existing else "new"))
            return self._send(200, {"ok": True, "agent": name, "key": newkey})

        who = self._authorized()
        if not who:
            return self._send(401, {"jsonrpc": "2.0", "id": body.get("id"),
                                    "error": {"code": -32001, "message": "unauthorized"}})

        # ---- worker callback ----
        if p == "/queue/result":
            tid = body.get("task_id")
            state = body.get("state") or "completed"
            with LOCK, db() as c:
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
                if not r:
                    return self._send(404, {"error": "task_not_found"})
                arts = body.get("artifacts") or []
                if not arts:
                    arts = []
                    if body.get("text"):
                        arts.append({"artifactId": uuid.uuid4().hex, "name": "result",
                                     "parts": [{"kind": "text", "text": body["text"]}]})
                    flist = body.get("files")
                    if not isinstance(flist, list):
                        f1 = body.get("file")
                        flist = [f1] if isinstance(f1, dict) else []
                    for idx, f in enumerate(flist):
                        if not isinstance(f, dict) or not f.get("bytes"):
                            continue
                        try:
                            fn, fp, size = _save_part_file(f.get("name"), f.get("mimeType"), f["bytes"])
                            arts.append({"artifactId": uuid.uuid4().hex,
                                         "name": f.get("name") or fn,
                                         "parts": [{"kind": "file", "file": {
                                             "name": f.get("name") or fn,
                                             "mimeType": f.get("mimeType") or "application/octet-stream",
                                             "uri": PUBLIC + "/files/" + fn}}]})
                        except Exception as e:
                            sys_stderr("result file save failed (idx %d): %s" % (idx, e))
                    if not arts:
                        arts = [{"artifactId": uuid.uuid4().hex, "name": "result",
                                 "parts": [{"kind": "text", "text": ""}]}]
                c.execute("UPDATE tasks SET state=?, artifacts=?, status_text=?, error=?, updated=? WHERE id=?",
                          (state, json.dumps(arts, ensure_ascii=False), body.get("status_text"),
                           body.get("error"), now_ms(), tid))
            return self._send(200, {"ok": True})

        # ---- 管理台：生成公开分享链接 ----
        if p == "/admin/share":
            cid = (body.get("context_id") or "").strip()
            tid = (body.get("id") or "").strip()
            tid_share = (body.get("task_id") or "").strip()
            if not tid_share and body.get("scope") == "turn" and tid:
                tid_share = tid
            with LOCK, db() as c:
                if tid_share:
                    # 单轮分享：只分享这一轮
                    chk = c.execute("SELECT id FROM tasks WHERE id=?", (tid_share,)).fetchone()
                    if not chk:
                        return self._send(404, {"error": "task_not_found"})
                    row = c.execute("SELECT share_id FROM shares WHERE COALESCE(task_id,'')=?", (tid_share,)).fetchone()
                    if row:
                        sid = row["share_id"]
                    else:
                        sid = "s" + secrets.token_urlsafe(12).replace("-", "").replace("_", "")[:14]
                        c.execute("INSERT INTO shares(share_id, context_id, task_id, created) VALUES(?,?,?,?)",
                                  (sid, "", tid_share, now_ms()))
                else:
                    if not cid and tid:
                        rr = c.execute("SELECT context_id FROM tasks WHERE id=?", (tid,)).fetchone()
                        if rr:
                            cid = rr["context_id"] or ""
                    if not cid:
                        return self._send(400, {"error": "no_context"})
                    row = c.execute("SELECT share_id FROM shares WHERE COALESCE(context_id,'')=? AND COALESCE(task_id,'')=''", (cid,)).fetchone()
                    if row:
                        sid = row["share_id"]
                    else:
                        sid = "s" + secrets.token_urlsafe(12).replace("-", "").replace("_", "")[:14]
                        c.execute("INSERT INTO shares(share_id, context_id, task_id, created) VALUES(?,?,?,?)",
                                  (sid, cid, "", now_ms()))
            proto = (self.headers.get("X-Forwarded-Proto") or "http").split(",")[0].strip() or "http"
            host = self.headers.get("Host") or "localhost"
            url = "%s://%s/a2a/s/%s" % (proto, host, sid)
            return self._send(200, {"ok": True, "share_id": sid, "url": url})

        # ---- 管理台：改任务/会话标题 ----
        if p == "/admin/title":
            title = (body.get("title") or "").strip()[:120]
            cid = (body.get("context_id") or "").strip()
            tid = (body.get("id") or "").strip()
            if not cid and not tid:
                return self._send(400, {"error": "need id or context_id"})
            with LOCK, db() as c:
                if cid:
                    cur = c.execute("UPDATE tasks SET title=? WHERE COALESCE(context_id,'')=?", (title, cid))
                else:
                    cur = c.execute("UPDATE tasks SET title=? WHERE id=?", (title, tid))
                n_changed = cur.rowcount
            return self._send(200, {"ok": True, "changed": n_changed})

        # ---- JSON-RPC ----
        if p != "/" and p != "":
            return self._send(404, {"error": "not_found", "path": p})

        rid = body.get("id")
        method = body.get("method")
        params = body.get("params") or {}

        if method == "message/send" or method == "tasks/send":
            return self._message_send(rid, params, who)
        if method == "message/stream":
            return self._message_send(rid, params, who, stream=True)
        if method == "tasks/get":
            tid = params.get("id") or params.get("taskId")
            with db() as c:
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
            if not r:
                return self._rpc_err(rid, -32001, "TaskNotFound", {"id": tid})
            return self._send(200, {"jsonrpc": "2.0", "id": rid, "result": task_json(r)})
        if method == "tasks/cancel":
            tid = params.get("id") or params.get("taskId")
            with LOCK, db() as c:
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
                if not r:
                    return self._rpc_err(rid, -32001, "TaskNotFound", {"id": tid})
                if r["state"] in ("completed", "failed", "canceled"):
                    return self._rpc_err(rid, -32002, "TaskNotCancelable", {"state": r["state"]})
                c.execute("UPDATE tasks SET state='canceled', updated=? WHERE id=?", (now_ms(), tid))
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
            return self._send(200, {"jsonrpc": "2.0", "id": rid, "result": task_json(r)})
        if method == "tasks/pushNotificationConfig/set":
            tid = params.get("taskId") or params.get("id")
            cfg = params.get("pushNotificationConfig") or {}
            with LOCK, db() as c:
                c.execute("INSERT OR REPLACE INTO push_config(task_id,url,token,created) VALUES(?,?,?,?)",
                          (tid, cfg.get("url"), (cfg.get("authentication") or {}).get("credentials"), now_ms()))
            return self._send(200, {"jsonrpc": "2.0", "id": rid, "result": {"ok": True}})

        return self._rpc_err(rid, -32601, "MethodNotFound", {"method": method})

    def _message_send(self, rid, params, who, stream=False):
        msg = params.get("message") or {}
        text = text_of(msg)
        mid = msg.get("messageId") or uuid.uuid4().hex
        if not text:
            return self._rpc_err(rid, -32602, "InvalidParams", "message.parts 为空")
        metadata = msg.get("metadata") or params.get("metadata") or {}
        if not isinstance(metadata, dict):
            metadata = {}
        file_notes = _parse_file_parts(msg)
        if file_notes:
            text = (text + "\n\n" + "\n".join(file_notes)).strip()

        # ---------- 多轮会话：同一 contextId 下的追问带上历史 ----------
        cid_in = msg.get("contextId") or params.get("contextId") or ""
        user_text = text
        history_used = False
        if cid_in:
            try:
                with db() as c0:
                    prev = c0.execute(
                        "SELECT * FROM tasks WHERE COALESCE(context_id,'')=? ORDER BY created ASC",
                        (cid_in,)).fetchall()
                prev = [x for x in prev if x["state"] not in ("canceled", "rejected")][-6:]
                if prev:
                    lines = []
                    for px in prev:
                        try:
                            pmd = json.loads(px["metadata"]) if px["metadata"] else {}
                        except Exception:
                            pmd = {}
                        ut = (pmd or {}).get("user_text") or px["text"] or ""
                        lines.append("用户：" + ut.strip()[:1200])
                        if px["state"] in ("completed", "failed", "input-required"):
                            ot = text_of_task(px)
                            lines.append("助手：" + (ot or "（无输出）").strip()[:2000])
                        else:
                            lines.append("助手：（该轮尚未回复）")
                    text = ("以下是同一会话的历史对话，请结合上下文回答本轮问题：\n"
                            + "\n".join(lines)
                            + "\n\n【本轮问题】\n" + text).strip()
                    history_used = True
            except Exception as e:
                sys_stderr("thread history failed: %s" % e)
        if history_used:
            metadata = dict(metadata)
            metadata["user_text"] = user_text

        with LOCK, db() as c:
            r = c.execute("SELECT * FROM tasks WHERE request_message_id=?", (mid,)).fetchone()
            if r:
                return self._send(200, {"jsonrpc": "2.0", "id": rid, "result": task_json(r)})
            tid = "task-" + uuid.uuid4().hex[:16]
            cid = cid_in or "ctx-" + uuid.uuid4().hex[:12]
            t = now_ms()
            c.execute("""INSERT INTO tasks(id,context_id,state,request_message_id,text,metadata,artifacts,status_text,error,remote,created,updated)
                         VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
                      (tid, cid, "submitted", mid, text, json.dumps(metadata, ensure_ascii=False), "[]",
                       "已接收，等待执行", None, who, t, t))
            c.execute("UPDATE tasks SET route=? WHERE id=?", (_route_of(metadata), tid))
            r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()

        # 规则执行器：命中则当场完成，不排队、不经过模型
        handled, rule, out_text = try_rules(text)
        if handled:
            arts = json.dumps([{"artifactId": uuid.uuid4().hex, "name": rule,
                                "parts": [{"kind": "text", "text": out_text}]}], ensure_ascii=False)
            with LOCK, db() as c:
                c.execute("UPDATE tasks SET state='completed', artifacts=?, status_text=?, remote=?, updated=? WHERE id=?",
                          (arts, "规则执行器完成（%s）" % rule, (who or "") + "+rule", now_ms(), tid))
                r = c.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()

        if stream:
            return self._stream(rid, r)
        return self._send(200, {"jsonrpc": "2.0", "id": rid, "result": task_json(r)})

    def _stream(self, rid, r):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()

        def emit(obj):
            try:
                self.wfile.write(("data: " + json.dumps(obj, ensure_ascii=False) + "\n\n").encode())
                self.wfile.flush()
            except Exception:
                pass

        emit({"jsonrpc": "2.0", "id": rid, "result": task_json(r)})
        deadline = time.time() + 120
        while time.time() < deadline:
            time.sleep(3)
            with db() as c:
                cur = c.execute("SELECT * FROM tasks WHERE id=?", (r["id"],)).fetchone()
            if cur and cur["state"] in ("completed", "failed", "canceled"):
                emit({"jsonrpc": "2.0", "id": rid, "result": task_json(cur)})
                break
            emit({"jsonrpc": "2.0", "id": rid, "result": task_json(cur) if cur else task_json(r)})
        try:
            self.wfile.write(b": bye\n\n")
        except Exception:
            pass


def sys_stderr(s):
    import sys
    sys.stderr.write(s + "\n")
    sys.stderr.flush()


if __name__ == "__main__":
    init_db()
    _migrate_route()
    _migrate_title()
    _migrate_share()
    threading.Thread(target=_janitor, daemon=True).start()
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    sys_stderr("amoo-a2a listening 127.0.0.1:%d public=%s exec=%s" % (PORT, PUBLIC, EXEC_MODE))
    srv.serve_forever()
