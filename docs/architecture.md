# Amoo A2A 架构与分工

## 一、三条链路

整套系统按「谁发起、谁执行」分成三条链路，共用同一个任务队列。

### 1. 接入链路：模型工具 → A2A

`plugin/`（`a2a-third-party`）跑在云端 OpenClaw 容器里，向模型暴露两个高层工具：

- `ask_third_party_agent({ target?, task })`：经原子能力工具层完成支付宝生活服务类请求；
- `ask_wechat_agent({ task })`：转换成端侧所需的 `{target, payload, timeout}`，启动微信消息 / 语音 / 视频通话。

模型只表达「场景 + 渠道 + 诉求」，不感知 A2A 报文、Token 与安全通道；这些都在插件内部完成。

### 2. 云端执行链路：定时任务 → 队列 → 结果

`executor/` 是云端执行端，跑在 OpenClaw 容器内，由定时任务按整点/半点接力唤醒：

```text
cron 触发 → wait.sh 轮询 /queue/pending → 拿到任务 → 逐个执行 → result.sh 回写 /queue/result
```

- 认领凭据：`~/.config/amoo-a2a/key`（Bearer Token），不入库。
- 身份隔离：不同班次用不同 worker 身份（如 `amoo-live`、`amoo-b`），队列按身份分区，互相看不到对方任务。
- 时间窗约束：每轮有总时长上限与停取闸门，到点让给下一班，避免一条任务跨时段做不完。

### 3. 设备执行链路：Worker APK → 队列

`worker-app/` 是装在手机上的执行端，认领 `route=device` 的任务。云端执行端认领 `route=cloud`，
两者共用同一队列，靠 `route` 与 worker 身份隔离。

## 二、网关提供的能力

服务端在云主机上，对外暴露：

| 端点 | 用途 |
|---|---|
| `GET /a2a/.well-known/agent-card.json` | Agent Card，声明协议版本、传输方式与能力 |
| `POST /a2a/` | JSON-RPC 主端点，需 `Authorization: Bearer <key>` |
| `GET /a2a/queue/pending?worker=&route=&max=` | 执行端拉取待办任务 |
| `POST /a2a/queue/result` | 执行端回写任务结果 |
| `GET /a2a/admin/threads`、`/a2a/admin/thread` | 管理台接口，按会话合并与展开 |
| `GET /a2a/` | 管理台页面（H5）：提交任务、查看执行记录与图片产物 |
| `/a2a/files/...` | 任务附件存储 |
| `/a2a/install.sh`、`/a2a/amoo.py` | 执行端 / CLI 安装脚本 |
| `/a2a/app.apk` | Worker APK 下载 |

## 三、为什么按目录分，而不是按功能分

这五块的**发布通道和生命周期完全不同**：

- `gateway/` 随服务器部署，改一次要重启服务；
- `worker-app/` 要打包成 APK，走独立发版与下载分发；
- `executor/` 是脚本 + 调度定义，随容器配置更新；
- `plugin/` 是 TypeScript 插件，需要构建产物 `dist/index.js`；
- `cli/` 是零依赖单文件，跟着网关一起发布。

按运行边界分目录，能保证每块只带自己需要的东西，不会把构建产物、APK 二进制、调度配置混在一起。

## 四、源码与数据边界

五块源码都在本仓库内，各自的运行时数据与敏感材料不入库：

| 目录 | 不入库的东西 |
|---|---|
| `gateway/` | `a2a.db*`、`keys.json`、`enroll_token`、`files/`、`public/mermaid.min.js`（第三方库，部署时下载） |
| `worker-app/` | `build/`、`*.apk`、签名库 `a2a.keystore` 及其口令 |
| `executor/` | 认领凭据（放在 `~/.config/amoo-a2a/key`，由 `AMOO_KEY_FILE` 指定） |
| `cli/` | 客户端配置（`~/.config/amoo/config.json`，权限 600） |
| `plugin/` | `node_modules/`，以及安装期写入的 token 类配置 |

网关的对外地址、数据目录、端口全部走环境变量；Worker 的默认网关地址为空，首次使用在应用内填写。
