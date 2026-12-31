# gateway — A2A 网关

零第三方依赖的单文件服务：`amoo_a2a.py`（Python 3.8+，仅标准库），加 `public/` 下的管理台页面与执行端安装文件。

## 文件

| 文件 | 说明 |
|---|---|
| `amoo_a2a.py` | 服务本体：任务队列、A2A 协议端点、管理台、附件存储、分享页 |
| `public/index.html` | 管理台页面（单文件，内联样式与脚本） |
| `public/amoo.py` | 执行端 / 客户端下载入口（内容同 `../cli/amoo.py`） |
| `public/install.sh` | 安装脚本下载入口（内容同 `../cli/install.sh`） |
| `public/mermaid.min.js` | 管理台渲染流程图用的第三方库，**不入库**，部署时自行放入 |

## 配置

全部走环境变量，源码内不写任何真实主机、端口与凭据：

| 变量 | 说明 | 默认 |
|---|---|---|
| `A2A_PORT` | 监听端口（建议只绑 127.0.0.1，前置反向代理暴露） | `8790` |
| `A2A_PUBLIC_URL` | 对外地址，用于 Agent Card 与附件直链 | `http://localhost/a2a` |
| `A2A_DATA_DIR` | 数据目录：db、keys、enroll_token、files、public | 脚本所在目录 |
| `A2A_DB` | SQLite 路径 | `<DATA_DIR>/a2a.db` |
| `A2A_KEYS` | 访问密钥表路径 | `<DATA_DIR>/keys.json` |
| `A2A_EXEC_MODE` | 执行模式 | `queue` |

## 启动

```bash
A2A_PUBLIC_URL=http://<your-gateway>/a2a A2A_DATA_DIR=/var/lib/amoo-a2a \
  python3 gateway/amoo_a2a.py
```

首次启动会自动建库建表；`keys.json`、`enroll_token` 不会自动创建，签发凭据前先手工生成 enroll token：
`python3 -c "import secrets;print(secrets.token_urlsafe(24))" > <DATA_DIR>/enroll_token && chmod 600 <DATA_DIR>/enroll_token`。
这三样连同 `a2a.db`、`files/` 都不入库。

## 对外端点

| 端点 | 说明 |
|---|---|
| `GET /.well-known/agent-card.json` | Agent Card：协议版本、传输方式、能力与技能列表 |
| `POST /` | JSON-RPC 主端点，需 `Authorization: Bearer <key>` |
| `GET /queue/pending?worker=&route=&max=` | 拉取该身份下的待执行任务 |
| `POST /queue/result` | 回写任务结果，body 含 `task_id`、`state`、`text` |
| `POST /enroll` | 签发执行端密钥，body 含 `name`、`token`（token 取自 `<DATA_DIR>/enroll_token`，需先手工生成） |
| `GET /stats` | 按状态统计任务数 |
| `GET /admin/threads`、`GET /admin/thread` | 管理台：按会话合并的列表与整段会话 |
| `POST /admin/title` | 改任务或会话标题 |
| `GET /s/<share_id>` | 会话分享页 |
| `/install.sh`、`/amoo.py`、`/app.apk` | 执行端与客户端下载 |
| `/files/...` | 任务附件 |

## 部署时补一个文件

管理台的流程图渲染依赖 mermaid，体积较大未入库：

```bash
curl -fsSL https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js \
  -o gateway/public/mermaid.min.js
```

缺失时管理台其余功能正常，只有流程图块不渲染。
