# executor — 云端抓取执行端

轮询 A2A 网关队列、执行任务、回写结果的三个脚本，以及驱动它们的定时任务定义。

## 脚本

| 脚本 | 作用 |
|---|---|
| `poll.sh` | 取一次待执行任务（`/queue/pending`，无任务返回 `{"tasks":[]}`） |
| `wait.sh [MAX_ITER] [INTERVAL] [WORKER]` | 阻塞轮询：每 `INTERVAL` 秒查一次，最多 `MAX_ITER` 次；查到任务立即输出并退出 |
| `result.sh <task_id> <state> <text...>` | 回写结果，`state` 取 `completed` / `input-required` / `failed` |

- 网关地址由环境变量 `AMOO_BASE_URL` 提供（形如 `http://<gateway>/a2a`），脚本不内置任何主机地址、端口或凭据。
- 凭据路径默认 `~/.config/amoo-a2a/key`，可用 `AMOO_KEY_FILE` 覆盖；密钥只放本机，不入库。
- `WORKER` 是认领身份，默认 `amoo-live`；不同班次用不同身份，队列按身份隔离。

## 定时任务

| 文件 | 班次 | 调度 | 认领身份 |
|---|---|---|---|
| `cron/relay-a.md` | 接力 A（整点班） | 每天 09:00–22:00 每小时 | `amoo-live` |
| `cron/relay-b.md` | 接力 B（半点班） | 每天 09:30–22:30 每小时 | `amoo-b` |

两班各跑 28 分钟为上限，中间重叠区间用于接续。起跑前有白天时段守卫与切换日过渡保护。

## 典型一轮

```text
wait.sh 100 10 amoo-live     # 最多等约 17 分钟，有任务立即返回
→ 逐条执行
→ result.sh <task_id> completed "<完整答案>"
→ 回到 wait.sh 继续等，满本轮时长上限即结束
```

停取闸门：本轮开始满 17 分钟后不再取新任务，只把手上的做完；认领后没有释放接口，
未完成的任务只有下一个同名班次才会重新取到，因此宁可空等也不要在剩余时间不够时认领。
