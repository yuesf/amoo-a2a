# RUNBOOK.md — Amoo A2A 工程说明与自主部署手册

本文件写给要接手本工程的大模型 / 自动化代理。读完这一个文件，应当能够：读懂工程结构、判断要部署什么、
按步骤把环境跑起来、验证每一环是否正常、在缺少信息时准确向人索取、在不缺信息时自己做完。

标注约定：

- `[自动]` —— 直接执行，不要问人。
- `[需人工]` —— 必须先向用户索取或确认，**不得自行编造、猜默认值、或拿示例值顶替**。
- `[确认后自动]` —— 先列出将要改动的对象与影响，得到用户一句确认后自行执行到底。

---

## 一、这个工程是什么

Amoo A2A 是一套「自然语言任务投递 → 分派 → 执行 → 回传」的系统，由五块组成，分属三种运行环境。

| 目录 | 组成 | 跑在哪 | 语言 / 依赖 | 启动方式 |
|---|---|---|---|---|
| `gateway/` | A2A 网关服务 | 一台有公网入口的 Linux 主机 | Python 3.8+，**仅标准库** | `python3 gateway/amoo_a2a.py` |
| `executor/` | 云端抓取执行端 | 与网关可达的容器或主机 | bash + curl + python3 | 由定时任务驱动 `wait.sh` |
| `worker-app/` | 手机端 Worker APK | Android 手机（minSdk 24） | Java + Android SDK 34 | `worker-app/build.sh` 构建后安装 |
| `cli/` | 命令行客户端 | 任意机器 | Python 3.8+，仅标准库 | `amoo.py` |
| `plugin/` | 云端接入插件 | 装了 OpenClaw 的容器 | TypeScript，需构建 | 构建产物 `plugin/dist/index.js` 由 OpenClaw 加载 |

三条链路共用网关的任务队列：

```text
模型侧 → plugin/ → 网关 POST /（JSON-RPC）
网关队列 → executor/（route=cloud）或 worker-app/（route=device）认领 → 执行 → POST /queue/result
```

读代码的顺序建议：`gateway/amoo_a2a.py` 的 `agent_card()` 与路由表 → `executor/README.md` →
`worker-app/src/.../PollService.java` → `plugin/src/dispatch.ts`。

---

## 二、先判定：这次要部署到什么程度

按用户诉求选场景，**不要默认做全套**。

| 场景 | 需要部署 | 判断依据 |
|---|---|---|
| A. 只想让人能通过 API 投任务、由云端执行 | `gateway/` + `executor/` | 用户说「跑起来」「部署网关」「能接任务」 |
| B. 还要手机端能执行设备侧任务 | A + `worker-app/` | 用户提到手机、APP、设备执行、无障碍 |
| C. 还要接进 OpenClaw 的工具链 | A（可选 + B）+ `plugin/` | 用户提到插件、工具、模型直调 |
| D. 只是取回结果、发任务 | 只装 `cli/` | 用户只想从某机器发任务 |

判定不了就问一句：「你要的是先让网关能接任务（场景 A），还是连手机端一起装（场景 B）？」问完按回答执行。

---

## 三、开工前必须拿到的输入

`[需人工]` 下面每一项都必须由用户明确给出。缺失时**停下来问**，并说明缺它会导致哪一步失败。

| 输入 | 用途 | 说明 / 建议 |
|---|---|---|
| 对外地址 | `A2A_PUBLIC_URL`，写进 Agent Card 与附件直链 | 形如 `http://<域名或IP>/a2a`，**必须与用户实际访问路径一致**，带子路径时不要漏 |
| 监听端口 | `A2A_PORT` | 默认 8790，只绑 127.0.0.1，由反向代理对外 |
| 数据目录 | `A2A_DATA_DIR` | 存 db、keys、enroll_token、files，建议独立目录便于备份 |
| 执行端认领身份 | executor 的 `WORKER` | 如 `amoo-live`，多班次就多个身份 |
| 签名库口令 | `A2A_KS_PASS` | 仅场景 B 需要；签名库 `a2a.keystore` 需用户提供，仓库不含 |
| 是否要开机自启 / 反代 / HTTPS | 决定是否写 systemd 与 nginx | 生产建议都要 |

`[自动]` 下面这些不需要问，直接生成：

- 管理员 / 执行端访问密钥：网关 `/enroll` 接口按名称签发，返回 `ak_` 开头的 key，写入执行端配置。
- enroll token：网关首次启动时在 `<A2A_DATA_DIR>/enroll_token` 生成，本机可读取，不外传。
- 数据库建表、目录创建、权限收紧（密钥文件 600）。

---

## 四、场景 A：网关 + 云端执行端

### A1. 部署网关 `[自动]`

```bash
# 1. 取代码
git clone <repo> amoo-a2a && cd amoo-a2a

# 2. 准备数据目录与配置（替换尖括号内的值为用户给定的实际值）
sudo mkdir -p <A2A_DATA_DIR>
sudo tee <A2A_DATA_DIR>/env <<'EOF'
A2A_PORT=<端口>
A2A_PUBLIC_URL=<对外地址>
A2A_DATA_DIR=<A2A_DATA_DIR>
A2A_EXEC_MODE=queue
EOF
sudo chmod 600 <A2A_DATA_DIR>/env

# 3. 放置管理台需要的静态页面与第三方渲染库
sudo mkdir -p <A2A_DATA_DIR>/public
sudo cp gateway/public/index.html gateway/public/amoo.py gateway/public/install.sh <A2A_DATA_DIR>/public/
curl -fsSL https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js \
  -o /tmp/mermaid.min.js && sudo cp /tmp/mermaid.min.js <A2A_DATA_DIR>/public/

# 4. 前台试跑，确认能起
set -a; . <A2A_DATA_DIR>/env; set +a
python3 gateway/amoo_a2a.py
```

看到 `amoo-a2a listening 127.0.0.1:<端口> public=<对外地址> exec=queue` 即启动成功。
注意网关读的是 `<A2A_DATA_DIR>/public/` 下的页面，不是仓库里的 `gateway/public/`。

### A2. 配成系统服务 `[确认后自动]`

```bash
sudo tee /etc/systemd/system/amoo-a2a.service <<'EOF'
[Unit]
Description=Amoo A2A Gateway
After=network.target

[Service]
Type=simple
User=<运行用户>
EnvironmentFile=<A2A_DATA_DIR>/env
ExecStart=/usr/bin/python3 <仓库绝对路径>/gateway/amoo_a2a.py
Restart=always
RestartSec=3
WorkingDirectory=<仓库绝对路径>

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload && sudo systemctl enable --now amoo-a2a
systemctl is-active amoo-a2a    # 期望 active
```

强调：服务只监听 127.0.0.1，对外一律走反向代理；`<仓库绝对路径>` 与 `<运行用户>` 必须是实际值。

### A3. 反向代理（可选，生产建议）`[确认后自动]`

关键点只有三个：透传 `Host`、透传 `X-Forwarded-Proto`、把 `/a2a/` 整段转发且**不剥前缀**（网关内部按 `/a2a` 设计路由）。

```nginx
location /a2a/ {
    proxy_pass http://127.0.0.1:<端口>/;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_read_timeout 600s;     # 任务执行可能很久，不要用默认 60s
}
```

改完 `nginx -t && nginx -s reload`。

### A4. 给执行端签发密钥 `[自动]`

签发凭据靠 enroll token，这个文件**不会自动创建**，首次部署必须先手工生成一次：

```bash
# 1. 生成 enroll token（一次性，权限 600，只在部署机保存）
python3 -c "import secrets;print(secrets.token_urlsafe(24))" \
  | sudo tee <A2A_DATA_DIR>/enroll_token >/dev/null
sudo chmod 600 <A2A_DATA_DIR>/enroll_token

# 2. 用 token 换执行端密钥：token 放在请求体，不是 Authorization 头
TOK=$(sudo cat <A2A_DATA_DIR>/enroll_token)
curl -s -X POST <对外地址>/enroll -H 'Content-Type: application/json' \
  -d "{\"name\":\"<执行端身份>\",\"token\":\"$TOK\"}"
# 返回 {"ok":true,"agent":"...","key":"ak_..."} → 写入执行端凭据文件，权限 600
```

同名重复调用会**轮换**该身份的密钥（旧的立刻失效），所以别把同一身份在多个地方各签一次。
文件缺失时该接口返回 `500 enroll_disabled`，token 不匹配返回 `401 invalid_enroll_token`。

### A5. 起云端执行端 `[自动]`

```bash
mkdir -p ~/.config/amoo-a2a && chmod 700 ~/.config/amoo-a2a
printf '%s' 'ak_...' > ~/.config/amoo-a2a/key && chmod 600 ~/.config/amoo-a2a/key
export AMOO_BASE_URL=<对外地址>
bash executor/poll.sh            # 期望输出 {"tasks":[]} 或带任务的 JSON
```

再挂一个定时任务，按 `executor/cron/relay-a.md` / `relay-b.md` 的描述配置调度（每小时一轮、单轮有
时长上限、worker 身份隔离）。执行端脚本不内置任何地址，缺 `AMOO_BASE_URL` 会直接报错退出，这是预期行为。

---

## 五、场景 B：再加手机端 Worker APK

### B1. 构建 `[需人工]`（缺签名库就停下来要）

```bash
# 依赖：JDK 8+、Android SDK（build-tools 34.0.0 + platform android-34）
cd worker-app
A2A_KS_PASS=<口令> A2A_KEYSTORE=<keystore 路径> ./build.sh
# 期望最后打印 SIGN_OK 与产物大小
```

签名库必须是用户提供的那一个。**不要为了跑通就新建签名库**——换签名会导致手机上的旧版本无法覆盖安装。

### B2. 安装与配置 `[需人工]`（必须在手机上操作）

1. 安装 `worker-app/A2AWorker.apk`。
2. 打开应用，填写网关地址（`<对外地址>`）与认领密钥（`ak_...`，与云端执行端不是同一个身份）。
3. 在系统设置里授予无障碍权限；Android 12+ 还需允许通知与「忽略电池优化」，否则前台服务会被杀。
4. 点开始运行，观察状态栏出现常驻通知。

这几步涉及系统授权与实体设备，代理无法代劳；做完后让用户把应用内显示的运行状态回报一次。

### B3. 验证设备链路 `[自动]`

投一条 `route=device` 的任务，确认被 APK 认领而非云端执行端：

```bash
curl -s -X POST <对外地址>/ \
  -H "Authorization: Bearer <执行端 key>" -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"message/send","params":{"message":{"role":"user","parts":[{"kind":"text","text":"打开手电筒"}],"metadata":{"route":"device"}}}}'
```

### B4. 安装 CLI `[自动]`

```bash
curl -fsSL <对外地址>/install.sh | bash -s -- <agent-name> <enroll-token>
# 或本仓库：cp cli/amoo.py ~/.local/bin/amoo && chmod +x ~/.local/bin/amoo
```

---

## 六、场景 C：接入 OpenClaw 插件

```bash
cd plugin && npm install && npm run build      # 产物 dist/index.js
```

插件默认值里不含真实域名，A2UI 转换地址等外部服务需在插件配置项里覆盖后再启用。构建完不要直接改线上
正在运行的插件副本，先在测试实例上验证工具调用。

---

## 七、验收清单（逐条跑，逐条核对）

`[自动]` 全部执行并把实际输出贴给用户，不要只说「已完成」。

| 检查 | 命令 | 期望 |
|---|---|---|
| 服务存活 | `systemctl is-active amoo-a2a` | `active` |
| Agent Card | `curl -s <对外地址>/.well-known/agent-card.json` | 200，`protocolVersion` 为 `0.3.0` |
| 鉴权生效 | `curl -s -o /dev/null -w '%{http_code}' <对外地址>/queue/pending` | `401` |
| 队列可读 | 带 key 请求 `<对外地址>/queue/pending?worker=<身份>&route=server&max=1` | `{"tasks":[]}` 或任务数组 |
| 管理台 | `curl -s -o /dev/null -w '%{http_code}' <对外地址>/` | `200` |
| 统计 | 带 key 请求 `<对外地址>/stats` | 含 `by_state` 的 JSON |
| 回写通路 | `bash executor/result.sh <task_id> completed "test"` | 返回 ok |
| 附件落盘 | 提交带附件的任务后看 `<A2A_DATA_DIR>/files/` | 出现文件 |

任何一条不符，先查第八节，再决定是否回滚；**不要带着失败项汇报成功**。

---

## 八、常见问题与处理（问答）

**Q1 起服务报 `Address already in use`。**
查占用：`ss -lntp | grep <端口>`。换端口改 `A2A_PORT`，或停掉旧进程。不要 kill 不认识的进程。

**Q2 Agent Card 返回的 url 不是我配的地址。**
`A2A_PUBLIC_URL` 没生效——检查 systemd 的 `EnvironmentFile` 是否加载、服务是否重启。反代带子路径时，
对外地址必须包含该子路径（如 `http://host/a2a`）。

**Q3 访问 `/queue/pending` 返回 401，但我带了 key。**
三种可能：key 与 worker 身份不匹配（队列按身份隔离，取不到就取不到）；key 已在 `keys.json` 里被吊销；
`Authorization` 头格式不对（必须是 `Bearer <key>`，不是 `Token`）。

**Q4 执行端 `wait.sh` 一跑就退出并提示缺 `AMOO_BASE_URL`。**
这是刻意设计：脚本不内置地址。设环境变量后重跑，或写进执行端的启动环境。

**Q4b `/enroll` 返回 `500 enroll_disabled`。**
`<A2A_DATA_DIR>/enroll_token` 不存在——网关不会自动生成它。按第四节 A4 的第 1 步手工生成后重试。

**Q4c `/enroll` 返回 `401 invalid_enroll_token`。**
token 比对的是请求体里的 `token` 字段，不是 `Authorization` 头；也可能文件被改过而服务没重启。核对后重试。

**Q5 任务一直 `working` 不动。**
先看是谁认领的：`GET /stats` 与 `GET /admin/threads`。认领后没有释放接口，超时任务只有下一个同名班次
才会重新取到。所以排查顺序是「认领对了吗 → 执行端还在跑吗 → 时间窗够不够」，而不是反复重投。

**Q6 附件 404。**
检查 `<A2A_DATA_DIR>/files/` 是否有文件、`A2A_PUBLIC_URL` 是否与实际访问路径一致、反代是否放行了
`/a2a/files/`。

**Q7 管理台打开空白或样式全乱。**
多为反代剥掉了 `/a2a/` 前缀，或 `index.html` 没部署到 `<A2A_DATA_DIR>/public/`。网关读数据目录下的
`public/`，不是仓库里的 `gateway/public/`。

**Q8 流程图不渲染。**
`public/mermaid.min.js` 没放进来，属预期降级，不影响其它功能。

**Q9 APK 装不上，提示签名不一致。**
换了签名库。必须用原来那把 `a2a.keystore`；确实找不回来，只能卸载旧版再装（会清掉应用内配置）。

**Q10 手机端不认领任务。**
按顺序查：应用内网关地址是否带 `/a2a` → 密钥是否与云端执行端撞了同一身份（撞了会被队列按身份分走）→
前台服务是否被杀（通知是否常驻）→ 无障碍是否授权。

**Q11 想换一台机器迁移。**
停旧服务 → 拷贝 `<A2A_DATA_DIR>` 整个目录（含 `a2a.db`、`keys.json`、`files/`）→ 新机改 `A2A_PUBLIC_URL`
与端口 → 起服务 → 跑第七节清单。密钥表随目录走，执行端不用重新签发。

**Q12 数据怎么备份。**
备份 `<A2A_DATA_DIR>`：`a2a.db`（含 wal/shm，先停服务或做在线备份）、`keys.json`、`files/`；
`enroll_token` 一起备，便于后续签发。

**Q13 任务结果想给外部系统用。**
走 `GET /admin/thread?context_id=` 取整段会话，或用 `cli/amoo.py` 的查询子命令。不要直连 `a2a.db`
改数据，队列状态与页面展示会不一致。

**Q14 能不能用一个 key 跑多个执行端？**
不建议。队列按 `worker` 身份分区，共用身份会互相抢任务；一个班次一个身份，密钥一对一。

**Q15 需要 HTTPS 吗。**
对外暴露就必须。做法是反代终止 TLS，同时把 `A2A_PUBLIC_URL` 改成 `https://...`，否则 Agent Card 与
附件直链仍是 http，客户端会报混合内容。

**Q16 部署要多久、要停服吗。**
首次部署约 10 分钟（不含 APK 与反代）；升级只需替换代码并 `systemctl restart`，数据在独立目录，不受影响。

---

## 九、安全边界（不可越过）

- 密钥、签名库、`enroll_token`、`keys.json`、`a2a.db` **一律不入版本库**；提交前用
  `git grep -nE "([0-9]{1,3}\.){3}[0-9]{1,3}|ak_[A-Za-z0-9]{6,}|Bearer [A-Za-z0-9]"` 自查。
- 不在日志、聊天记录、命令行参数里明文打印密钥；需要落盘时 `chmod 600`。
- 改动线上库、删任务、删附件、`git push --force` 属不可逆操作，必须先向用户复述影响再执行。
- 不为了让流程跑通而放宽鉴权、改默认口令、关掉证书校验。
- 部署涉及的钱、域名、证书、账号授权类动作，只提示用户去做，不代办。

---

## 十、完成后的汇报格式

按下面三项写，缺一项就算没交付：

1. **做了什么**：部署了哪几块、各自的地址与端口、服务名、数据目录。
2. **验证结果**：第七节每条的实测输出（状态码 / 返回片段），失败项如实列出。
3. **还差什么**：需要用户补的输入（口令、授权、域名解析）、下一步建议动作。
