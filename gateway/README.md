# gateway — A2A 网关（服务端）

**源码尚未纳入仓库**，仍在云服务器上。本文件记录它在系统中的位置与对外契约，便于补齐源码后对照。

## 职责

- 维护任务队列，按 `route`（`cloud` / `device`）与 worker 身份分区
- 提供 A2A 协议端点（Agent Card、JSON-RPC）
- 托管管理台页面：提交任务、查看执行记录、任务详情与图片产物
- 存储任务附件
- 分发执行端安装脚本与 Worker APK

## 对外契约

| 端点 | 说明 |
|---|---|
| `GET /.well-known/agent-card.json` | Agent Card：协议版本、传输方式、能力声明 |
| `POST /` | JSON-RPC 主端点，需 `Authorization: Bearer <key>` |
| `GET /queue/pending?worker=&route=&max=` | 拉取该身份下的待执行任务 |
| `POST /queue/result` | 回写任务结果，body 含 `task_id`、`state`、`text` |
| `GET /stats` | 按状态统计任务数 |
| `GET /admin/threads?q=&state=&route=&limit=&offset=` | 管理台：按会话合并的任务列表 |
| `GET /admin/thread?context_id=` | 管理台：整段会话详情 |
| `GET /app.apk` | Worker APK 下载 |
| `GET /amoo.py`、`GET /install.sh` | CLI 与安装脚本 |
| `GET /files/...` | 任务附件 |

## 现存状态

- 服务在线，队列可用（管理台 `/` 返回 200，未带 key 的 `/queue/pending` 返回 401 与鉴权提示）
- 源码目录在服务器上，本地无副本，也无源码下载端点

## 补齐源码

见 `../docs/architecture.md` 第四节「源码取回」。
