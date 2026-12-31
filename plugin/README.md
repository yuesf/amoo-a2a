# a2a-third-party

小跃云端 A2A / 端侧 A2A 启动入口插件。对模型暴露两个高层工具：

- `ask_third_party_agent({ target?, task })`：经**原子能力工具层（node 通道）**完成支付宝生活服务类请求（水电燃气缴费、话费充值、账单查询等）。
- `ask_wechat_agent({ task })`：调用端侧
  `proxy_third_party_ability_wechat_voice_control` 启动微信消息、语音电话或视频电话 A2A。
  工具接收自然语言文本，再转换为端侧所需的 `{target,payload,timeout}`；普通情况云端接收 `{code,message}`，
  A2A 报文、安全通道和微信内后续交互都在端侧。
  若端侧返回 `17001/WxNotInstalled` 或 `17002/WxVersionTooLow`，则返回端侧协议规定的
  微信安装/升级 CardEnvelope（`taskStatus=90`），其它非 `0` 码仍保留普通结果。

## 设计要点

- **协议无感、渠道可见**：模型按场景+偏好选 `target`(渠道) + 用 `task` 表达诉求，只收到干净自然语言（必要时附 `cards`）；不感知 A2A/协议/Token，用户侧转述也剥离渠道字样。
- **微信 direct ability**：微信不进入支付宝 target，不走 base64 relay 信封。云端固定发送
  `{target:"wechat", payload:<JSON string>, timeout:<ms>}`，其中 payload 包含
  `operation:"start"`、`contextId`、`turnId:0` 和 `inputVoiceText`，严格遵循原子能力
  约定的扁平结构。`contextId` 参考支付宝优先使用框架 `sessionId`，缺失时使用
  `sessionKey`，都没有时回落 `ctx-001`，再拼接本次 `toolCallId`（用于避免同一会话
  重复提交相同的 `contextId + turnId=0`）。
  `code=0` 仅表示微信已拉起，用户仍需在微信内继续操作；不得向用户表述为消息已发送、
  电话已拨出/接通或操作已完成。其它普通结果转述端侧 `message`，启动超时不自动重试；
  `17001/WxNotInstalled`、`17002/WxVersionTooLow`，以及宿主包装码
  `ABILITY_CALL_FAILED` 搭配明确的微信未安装/版本过低原文，分别转换为安装/升级卡。仅对
  `Amoo-CommonAbility双向PerfBinder协议.md` 明确定义的微信错误做协议映射；其它原子能力
  错误码（数字或字符串）保持原值返回，不根据错误文案猜测或改写。返回码优先级固定为
  原子能力自身 `code` > 端侧/宿主 `errorCode` > 微信链路 7001/7002/7003 归一错误；
  对 `ABILITY_CALL_FAILED` 这类通用包装码，仅在文案精确命中协议定义的 SDK 错误时执行映射；
  选中的协议已定义 SDK 枚举仍按协议映射。该规则不影响支付宝
  17001（未安装）/17002（未登录）的既有语义。
- **云端零凭证**：拉起 App、证书链+ECDH 握手、AES-GCM 加解密、Token 填装、IPC 保活/重连全部由工具层完成；
  云端只填 Token 占位符 `__TOKEN_PLACEHOLDER__`，不持有任何凭证。
- **单 execute 编排**：路由 → 组装(buildPayload) → 透传(invokeToolLayer) → 解析(parse) → 落 session → 转述(narrate)。
  - **第一跳 relay**：adapter 宿主经 `api.runtime.nodes.invoke`（NodesProxy）；openclaw 宿主经 `ability-cli exec`。
  - **支付宝阿宝卡片**：`target=alipay_xui` 时，工具结果直接返回 `jsonrpc/result`、`structuredContent`、`_meta` 与兼容文本，宿主可在一次工具调用内渲染，不需要模型执行二跳。
  - **生活服务卡片**：`target=alipay` 保留既有 `life_service` 卡片协议。
- **多轮**：`sessionKey ↔ contextId` 索引 + 中性轮次，落 `os.tmpdir()`（会话级临时，重启即丢，为设计预期）。

## 模块

| 文件 | 职责 |
| --- | --- |
| `index.ts` | 注册 `ask_third_party_agent` / `ask_wechat_agent`，分别进入 relay / direct-ability 链路 |
| `src/pipeline.ts` | `runA2ARelay`：可测的 execute 核心 |
| `src/wechat.ts` | `runWechatVoiceControl`：微信 `{target,payload,timeout}` direct ability 启动链路 |
| `src/wechat-card.ts` | 微信安装/升级态 Card Center envelope（`templateType=wechat`、`taskStatus=90`） |
| `src/codec.ts` | `buildPayload` / `parse` / `narrate`（纯函数） |
| `src/a2a-frames.ts` | SSE 分帧 / 取终态帧 |
| `src/transport.ts` | `invokeToolLayer`：adapter 走 `api.runtime.nodes.invoke`；openclaw 走 `ability-cli exec` |
| `src/route.ts` | `resolveTarget` target 路由（校验模型所选 + 关键词兜底）+ `friendlyError` 错误转述 |
| `src/session-store.ts` | tmp 原子读写 + sessionKey↔contextId 索引 |
| `src/config.ts` | 配置与默认值 |
| `test/mock-alipay-agent.ts` | **测试夹具**：mock 支付宝 agent（注入式 GatewayInvoker） |

## 测试

```bash
pnpm install
pnpm test       # vitest：支付宝 relay 与微信 direct ability
pnpm typecheck
```

`mock-alipay-agent.ts` 以一个注入式 `GatewayInvoker` 模拟「工具层→node→ability.call→支付宝」整条链路，
响应结构对齐真实端侧（`result.status.state` 对象 + `result.artifact.parts[]` 的 quickCard / 文本），
覆盖：卡片场景、input-required、SSE 多帧、工具层错误码、智能体业务错误(40002)、网关失败、多轮 contextId、失败不脏 session。

## 配置（`plugins.entries.a2a-third-party.config`）

- `targets.<id>.{id,scenario,keywords,agentId,url,relayMethod,relayTarget?,method?,streaming,packageName,productVersion,metaDataFields,wrapParams,tokenPlaceholder,tokenPlaceholderPath,profile?,cardTaskTitle?,abaoCard?}`
- 顶层 `nodeName`、`nodeInvokeCommand`、`allowByDefault`、`defaultTarget?`、`timeout`、`maxHistoryMessages`、`gatewayTimeoutMs?`
- `wechat.{abilityMethod,timeoutMs,gatewayTimeoutMs}`，缺省分别为
  `proxy_third_party_ability_wechat_voice_control`、`30000`、`60000`

> `agentId`/`url`/`streaming`/`packageName`/`productVersion`/`metaDataFields` 接入期由运维从 AgentCard 取得后静态配置；`method` 缺省由 `streaming` 推导；云端不 runtime 调 AgentCard、不持 `appSecret`。
