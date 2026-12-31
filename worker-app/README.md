# worker-app — 手机端 Worker APK

Android 端执行器：前台服务轮询网关队列，认领 `route=device` 的任务，用无障碍服务与广播在设备侧执行动作并回传结果。

## 结构

```
worker-app/
├── AndroidManifest.xml            权限、组件与无障碍服务声明
├── build.sh                       构建 + 签名脚本（aapt2 / javac / d8 / apksigner）
├── res/
│   ├── xml/accessibility_config.xml   无障碍服务配置
│   └── values/strings.xml             文案
└── src/com/khy/a2aworker/
    ├── MainActivity.java          配置界面：网关地址、密钥、轮询间隔、开关
    ├── Prefs.java                 SharedPreferences 读写
    ├── PollService.java           前台轮询服务：认领任务、执行、回写
    ├── ChatReaderService.java     无障碍服务：读屏与代发消息
    ├── ActionReceiver.java        广播接收：由外部指令触发动作
    ├── BootReceiver.java          开机自启
    └── CtxHolder.java             全局 Context 持有
```

## 构建

需要 Android SDK（build-tools 34.0.0 + platform android-34）：

```bash
cd worker-app
A2A_KS_PASS=<签名口令> ./build.sh
```

可选变量：`ANDROID_HOME`、`A2A_KEYSTORE`（签名库路径，默认同目录 `a2a.keystore`）、
`A2A_KEY_ALIAS`（默认 `a2a`）、`A2A_WORKER_DEPLOY`（填了就把产物额外拷贝到该目录）。

产物 `worker-app/A2AWorker.apk` 与 `build/` 都不入库。

## 配置

应用内填写网关地址与密钥，存储在 `SharedPreferences("a2a")`：

| 键 | 说明 |
|---|---|
| `base_url` | 网关地址（形如 `http://<gateway>/a2a`），**默认空**，不内置任何主机 |
| `key` | 认领凭据 |
| `interval` | 轮询间隔秒数，默认 3 |
| `auto_dispatch` / `auto_send` / `keep_foreground` / `running` | 自动投递、自动发送、前台保活、运行开关 |

## 注意

- 签名库 `a2a.keystore` 与口令属敏感材料，只在部署机保存，仓库不收录；`build.sh` 要求用 `A2A_KS_PASS` 传入。
- 无障碍服务需要用户在系统设置里手动授权，未授权时读屏与代发类动作不可用。
- 设备执行与云端执行共用同一队列，靠 `route` 与 worker 身份隔离。
