# cli — 命令行客户端

零依赖单文件客户端，用于绑定网关和直接投递任务，不需要 OpenClaw 运行时。

## 文件

| 文件 | 说明 |
|---|---|
| `amoo.py` | 客户端本体（Python 3.8+，仅标准库），由网关 `/amoo.py` 提供 |
| `install.sh` | 安装脚本，下载 `amoo.py` 到 `~/.local/bin/amoo`（`/usr/local/bin` 可写时优先） |

## 安装与绑定

```bash
curl -fsSL <gateway>/install.sh | bash -s -- <agent-name> <enroll-token>
```

脚本会检查 python3，安装客户端，然后用 `bind` 写入配置：

```bash
amoo bind --url <gateway> --name <agent-name> --token <enroll-token>
```

- 配置目录：`~/.config/amoo`（可用 `AMOO_CONFIG_DIR` 覆盖），配置文件名 `config.json`
- 网关地址：`AMOO_URL`，默认指向线上网关
- 自签证书环境用 `AMOO_INSECURE=1` 让安装脚本带 `-k`
- 退出码：`0` 成功、`2` 用法错误、`3` 鉴权失败、`4` 超时、`5` 上游错误、`6` 任务挂起

## 注意

客户端只负责投递与取回，任务由网关按 `route` 分派给云端执行端或设备执行端，不在客户端执行。
