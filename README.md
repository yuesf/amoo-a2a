# amoo-a2a

Amoo A2A 整套系统的代码仓库。系统不是单个程序，而是跨三类运行环境、五块代码协同工作。

## 目录划分

| 目录 | 对应组成 | 运行环境 | 说明 |
|---|---|---|---|
| `gateway/` | A2A 网关（服务端） | 云服务器 | 单文件 Python 服务：Agent Card、JSON-RPC 端点、任务队列、管理台页面、附件存储 |
| `worker-app/` | 手机端 Worker APK | STEPX Neo 手机 | Java 源码加构建脚本：设备执行端，认领 `route=device` 的任务并执行回传 |
| `executor/` | 云端抓取执行端 | 云端容器 | 定时唤醒、轮询队列、回写结果，认领 `route=cloud` 的任务 |
| `plugin/` | 云端接入插件 `a2a-third-party` | 云端容器 | 把模型发起的工具请求转换成 A2A 调用 |
| `cli/` | CLI 客户端 | 任意机器 | 绑定网关、直接投递任务 |
| `docs/` | 文档 | — | 架构、协议与部署说明 |

## 各部分怎么起

- 网关：`python3 gateway/amoo_a2a.py`，配置见 `gateway/README.md`（数据目录与对外地址都走环境变量）。
- Worker APK：`cd worker-app && A2A_KS_PASS=<口令> ./build.sh`，产物不入库。
- 插件：`cd plugin && npm i && npm run build`，产物 `plugin/dist/index.js` 由 OpenClaw 加载。
- 执行端：`executor/wait.sh`、`poll.sh`、`result.sh` 读取 `~/.config/amoo-a2a/key` 访问网关；调度由 `executor/cron/` 下的定时任务定义驱动。
- CLI：`curl -fsSL <gateway>/install.sh | bash -s -- <agent-name> <enroll-token>`。

详细说明见 `docs/architecture.md`。

## 安全约定

仓库内**不含**任何云主机地址、端口、密钥、令牌与真实服务域名，具体约定：

- 网关地址一律由环境变量提供：执行端与安装脚本用 `AMOO_BASE_URL`，客户端用 `AMOO_URL`；缺省不写任何默认主机。
- 凭据不落库：执行端从 `~/.config/amoo-a2a/key` 读（可用 `AMOO_KEY_FILE` 覆盖），客户端写在 `~/.config/amoo/config.json`（权限 600）。
- 第三方内部网关域名在源码里替换为 `*.example.com` 占位，部署时通过插件配置项覆盖。
- 定时任务定义的 worker 身份（`amoo-live` / `amoo-b`）只是认领标签，不含凭据。
- 提代码前请自查：`git grep -nE "([0-9]{1,3}\.){3}[0-9]{1,3}|ak_|Bearer "`，命中即需替换为占位。
