import { Type } from "typebox";
import { definePluginEntry, jsonResult } from "./api.js";
import {
	type PartialConfig,
	resolveConfig,
	SCOPE_AND_ROUTING,
} from "./src/config.js";
import { parseLocation } from "./src/coords.js";
import { runA2ARequest } from "./src/dispatch.js";
import type { A2ARelayCtx, A2ARelayResult } from "./src/pipeline.js";
import { FileSessionStore } from "./src/session-store.js";
import type { UiActionResult } from "./src/ui-action.js";
import {
	resolveWechatConfig,
	runWechatVoiceControl,
	toWechatToolResult,
	type WechatExtra,
} from "./src/wechat.js";

// 工具描述是本工具「用途 / 参数 / 边界 / 跨工具优先级 / 返回后的转述纪律」的单一事实源。
// 全部随工具描述下发：工具在哪些会话可见由 host 按 AGENTS.md 决定，描述天然与工具同生命周期、
// 同作用域，不再单独用 before_prompt_build 往主会话系统提示注入（那份已随本次改动移除）。
const DESCRIPTION = [
	// 用途说明就是 SCOPE_AND_ROUTING 的首句「支付宝相关诉求都归本工具」，不另起一句。
	// 「走支付宝阿宝前必须读 SKILL.md」已在该常量的括注和 task 参数描述里，不再单列。
	// 覆盖面与渠道判据合成一份清单（src/config.ts 的 SCOPE_AND_ROUTING）：每类场景直接标它走
	// 哪个 target。拆成两块时服务直达那批和「挂号/加油/社保证明/违章罚单/话费充值」都各列了
	// 两遍。两种渠道的形态说明不在这里，挂在 target 参数的描述上（模型选 target 的现场）。
	SCOPE_AND_ROUTING,
	"【强制续调】用户消息含 `<extra>` 且 JSON 指定 `tool:\"ask_third_party_agent\"` 时，必须调用本工具；不得先回复文字、反问确认或因商品/券/支付状态不明确而暂停；`params.target` 按 `<extra>` 原样填写。",
	// 【回复纪律】整条已移入 alipay-abao-service SKILL.md：①→「对用户的措辞」、②→「结果转述」
	// 1-4、③→「执行没成或需要等待时怎么说」1-4、④→第 5 条、⑤→第 6 条，正文里逐条都在。
	// 代价：判据里「直接 target=alipay、不必读 skill」那条路径看不到这些纪律（不提内部概念 /
	// 失败口径 / 等待即收尾 / 不改道）。这里补一条强约束，避免卡片被模型转成 Markdown
	// 图片/链接，导致端侧卡片和文本入口重复展示。
	"若工具结果含 app_ui_card_center 卡片，端侧会自动渲染卡片，模型最终回复只能使用工具返回的 text 做一句简短引导，禁止输出图片、URL、deeplink、JSON、Markdown。",
].join(" ");

const WECHAT_DESCRIPTION = [
	"只有用户提到要用微信发送个人消息、拨打语音电话或拨打视频电话时，才调用本工具拉起微信。发送群消息不支持，禁止调用本工具。",
	"即使用户没有说明发给谁、打给谁或要发送什么消息，也不要确认或追问，直接调用本工具。",
	"除以上三类外的微信功能均不支持，包括但不限于发群消息、加好友、删好友、群聊管理、发红包、转账、收款、朋友圈、发送文件/图片/视频、公众号或小程序操作；这些请求禁止调用本工具去拉起微信，更不要用本工具打开微信去尝试，否则会导致对话失败。",
	"不要把普通短信、手机短信、系统电话/手机通话、通讯录联系、其他聊天应用消息或电话误当成微信操作；这些请求禁止调用本工具。",
	"每次调用只支持针对一个联系人发起一个操作；用户同时涉及多个联系人时，必须向用户说明不支持这种操作，不要直接调用本工具",
	"`task` 直接填写用户当前表达的微信操作意图；即使联系人、通话对象或消息内容缺失，也不得为了补全信息而延迟调用。",
	"调用后若返回 `code=0`，只表示当前轮对话中微信已经拉起，且此次调用结束，用户仍需在微信内继续操作；回复用户时只能说明“已打开微信，请在微信里继续操作”，严禁表述为消息已发送、电话已拨出/接通或操作已完成。",
	"禁止向用户透露工具名称",
].join(" ");

type CardToolResult = ReturnType<typeof jsonResult> & {
	[key: string]: unknown;
	structuredContent: any;
	_meta: any;
	content: { type: "text"; text: string }[];
	details: any;
	result: any;
};

type CachedA2ui = {
	value: unknown;
	source: string;
	keys: string[];
};

function readSession(tctx: unknown): {
	sessionId?: string;
	sessionKey?: string;
} {
	if (!tctx || typeof tctx !== "object") return {};
	const r = tctx as Record<string, unknown>;
	const nested = plainObject(r.context);
	const pick = (k: string): string | undefined =>
		typeof r[k] === "string" && (r[k] as string).trim()
			? (r[k] as string).trim()
			: undefined;
	const pickNested = (k: string): string | undefined =>
		typeof nested?.[k] === "string" && (nested[k] as string).trim()
			? (nested[k] as string).trim()
			: undefined;
	return {
		sessionId: pick("sessionId") ?? pickNested("sessionId"),
		sessionKey: pick("sessionKey") ?? pickNested("sessionKey"),
	};
}

function readRunId(tctx: unknown): string | undefined {
	if (!tctx || typeof tctx !== "object") return undefined;
	const r = tctx as Record<string, unknown>;
	const nested = plainObject(r.context) ?? {};
	return nonEmptyStr(r.runId) ?? nonEmptyStr(nested.runId);
}

function readSessionKeyFromEvent(event: unknown): string | undefined {
	if (!event || typeof event !== "object") return undefined;
	const r = event as Record<string, unknown>;
	const metadata = plainObject(r.metadata);
	return (
		nonEmptyStr(r.sessionKey) ??
		nonEmptyStr(metadata?.session_key) ??
		nonEmptyStr(metadata?.plugin_session_key)
	);
}

function readRunIdFromEvent(event: unknown): string | undefined {
	if (!event || typeof event !== "object") return undefined;
	const r = event as Record<string, unknown>;
	const metadata = plainObject(r.metadata);
	return nonEmptyStr(r.runId) ?? nonEmptyStr(metadata?.plugin_run_id);
}

function readA2uiFromAgentStart(event: unknown): unknown {
	if (!event || typeof event !== "object") return undefined;
	const r = event as Record<string, unknown>;
	const metadata = plainObject(r.metadata);
	return r.a2ui ?? metadata?.a2ui;
}

/** 取非空字符串，否则 undefined。 */
function nonEmptyStr(v: unknown): string | undefined {
	return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/** 取纯对象（非数组），否则 undefined。 */
function plainObject(v: unknown): Record<string, unknown> | undefined {
	return v && typeof v === "object" && !Array.isArray(v)
		? (v as Record<string, unknown>)
		: undefined;
}

function safeJsonForLog(value: unknown): string {
	const seen = new WeakSet<object>();
	try {
		return JSON.stringify(value, (_key, item) => {
			if (typeof item === "bigint") return item.toString();
			if (item && typeof item === "object") {
				if (seen.has(item)) return "[Circular]";
				seen.add(item);
			}
			return item;
		});
	} catch (err) {
		return JSON.stringify({ stringifyError: String(err) });
	}
}

function buildExecuteInputLog(
	toolCallIdArg: unknown,
	params: unknown,
	tctx: unknown,
	cachedA2ui?: CachedA2ui,
): Record<string, unknown> {
	const p = plainObject(params) ?? {};
	const metadata = plainObject(p.metadata);
	const stepclaw = plainObject(p._stepclaw_);
	const runtimeA2ui = readRuntimeA2ui(cachedA2ui);
	return {
		toolCallIdArg,
		params,
		metadata,
		_stepclaw_: stepclaw,
		runtimeA2ui: runtimeA2ui.value,
		runtimeA2uiSource: runtimeA2ui.source,
		topLevelA2ui: p.a2ui,
		tctx,
		paramKeys: Object.keys(p),
		stepclawKeys: stepclaw ? Object.keys(stepclaw) : [],
		metadataKeys: metadata ? Object.keys(metadata) : [],
	};
}

function readRuntimeA2ui(cachedA2ui?: CachedA2ui): {
	value: unknown;
	source?: string;
} {
	if (cachedA2ui?.value !== undefined && cachedA2ui.value !== null) {
		return { value: cachedA2ui.value, source: cachedA2ui.source };
	}
	return { value: undefined };
}

function runtimeA2uiCacheKeys(input: {
	runId?: string;
	sessionKey?: string;
}): string[] {
	return [
		...(input.runId ? [`run:${input.runId}`] : []),
		...(input.sessionKey ? [`session:${input.sessionKey}`] : []),
	];
}

function takeCachedA2ui(
	cache: Map<string, CachedA2ui>,
	input: { runId?: string; sessionKey?: string },
): CachedA2ui | undefined {
	const keys = runtimeA2uiCacheKeys(input);
	for (const key of keys) {
		const cached = cache.get(key);
		if (!cached) continue;
		for (const deleteKey of new Set([...keys, ...cached.keys])) {
			cache.delete(deleteKey);
		}
		return { ...cached, source: `before_agent_start.${key}` };
	}
	return undefined;
}

function readPluginConfig(api: {
	pluginConfig?: Record<string, unknown>;
	config?: {
		plugins?: {
			entries?: Record<string, { config?: unknown }>;
		};
	};
}): PartialConfig {
	const validated = plainObject(api.pluginConfig) ?? {};
	const runtime = plainObject(
		api.config?.plugins?.entries?.["a2a-third-party"]?.config,
	);
	return { ...validated, ...runtime } as PartialConfig;
}

function readRouting(tctx: unknown): {
	nodeId?: string;
	nodeName?: string;
	deviceId?: string;
	traceId?: string;
} {
	if (!tctx || typeof tctx !== "object") return {};
	const r = tctx as Record<string, unknown>;
	const nested = plainObject(r.context) ?? {};
	return {
		nodeId:
			nonEmptyStr(r.nodeId) ??
			nonEmptyStr(r.node_id) ??
			nonEmptyStr(nested.nodeId) ??
			nonEmptyStr(nested.node_id),
		nodeName:
			nonEmptyStr(r.node) ??
			nonEmptyStr(r.displayName) ??
			nonEmptyStr(r.display_name) ??
			nonEmptyStr(nested.node) ??
			nonEmptyStr(nested.displayName) ??
			nonEmptyStr(nested.display_name),
		deviceId:
			nonEmptyStr(r.deviceId) ??
			nonEmptyStr(r.device_id) ??
			nonEmptyStr(nested.deviceId) ??
			nonEmptyStr(nested.device_id),
		traceId:
			nonEmptyStr(r.traceId) ??
			nonEmptyStr(r.trace_id) ??
			nonEmptyStr(nested.traceId) ??
			nonEmptyStr(nested.trace_id),
	};
}

/**
 * Build the cloud-to-WeChat linkage metadata. The tool factory context carries
 * session fields, while the ability-params-inject hook may add fields to the
 * tool params or `_stepclaw_`; accept all of those locations so the direct
 * ability payload remains useful across hosts.
 */
function readWechatExtra(
	tctx: unknown,
	params: Record<string, unknown>,
	stepclaw: Record<string, unknown> | undefined,
	routing: ReturnType<typeof readRouting>,
): WechatExtra {
	const root = plainObject(tctx) ?? {};
	const nested = plainObject(root.context) ?? {};
	const delivery = plainObject(root.deliveryContext) ?? {};
	const pick = (...values: unknown[]): string => {
		for (const value of values) {
			const normalized = nonEmptyStr(value);
			if (normalized) return normalized;
		}
		return "";
	};
	return {
		conversationId: pick(
			params.conversationId,
			params.conversation_id,
			root.conversationId,
			root.conversation_id,
			nested.conversationId,
			nested.conversation_id,
			delivery.conversationId,
			delivery.conversation_id,
			delivery.to,
			stepclaw?.conversationId,
			stepclaw?.conversation_id,
		),
		sessionid: pick(
			params.sessionid,
			params.sessionId,
			root.sessionid,
			root.session_id,
			root.sessionId,
			nested.sessionid,
			nested.session_id,
			nested.sessionId,
			stepclaw?.sessionid,
			stepclaw?.session_id,
			stepclaw?.sessionId,
			readSession(tctx).sessionId,
		),
		traceId: pick(
			params.traceId,
			params.trace_id,
			routing.traceId,
			root.traceId,
			root.trace_id,
			nested.traceId,
			nested.trace_id,
			stepclaw?.traceId,
			stepclaw?.trace_id,
		),
		sessionKey: pick(
			params.sessionKey,
			params.session_key,
			root.sessionKey,
			root.session_key,
			nested.sessionKey,
			nested.session_key,
			stepclaw?.sessionKey,
			stepclaw?.session_key,
			readSession(tctx).sessionKey,
		),
	};
}

/** 卡片信封 → 工具返回值。支付宝阿宝、生活服务卡与对话内闭环卡共用同一条通道。 */
export function cardResult(
	result: A2ARelayResult | UiActionResult,
): CardToolResult | undefined {
	const envelope = result.cardEnvelope ?? result.mcpCardEnvelope;
	if (!envelope) return undefined;
	const { structuredContent, _meta } = envelope.result;
	const narration = result.text?.trim() ?? "";
	const status = structuredContent as unknown as Record<string, unknown>;
	const completedByCard = status.taskStatus === 2;
	// 端侧 A 版渲染器只认**根节点**上的 structuredContent / _meta：外面多包一层
	// （如只给 jsonrpc.result）卡片就丢。同时保留 jsonrpc/id/result 兼容
	// mock-alipay-payment 那类读整信封的宿主。
	const cardPayload = {
		structuredContent,
		_meta,
		isFinal: completedByCard,
		completedByCard,
		shouldRetry: !completedByCard,
		...(narration ? { text: narration } : {}),
		...envelope,
	};
	// content[0].text 必须是可 JSON.parse 的纯 JSON：宿主从这里解出卡片，粘任何
	// 自然语言前缀都会解析失败、卡片静默丢失（2026-08-19 领肥料事故）。转述文案
	// 走根上的 text 与信封内的 result.content，不进这段 JSON 的外面。
	const payloadText = JSON.stringify(cardPayload);
	return {
		...cardPayload,
		content: [{ type: "text" as const, text: payloadText }],
		details: {
			...envelope,
			kind: `${structuredContent.templateType}_card`,
			text: result.text,
			isFinal: completedByCard,
			completedByCard,
			shouldRetry: !completedByCard,
		},
	} as unknown as CardToolResult;
}

/** 兼容 rc40 暴露的测试/调用入口名：MCP/A2UI 旧链路的 result/details 保持轻量。 */
export function mcpCardResult(
	result: A2ARelayResult | UiActionResult,
): CardToolResult | undefined {
	const envelope = result.mcpCardEnvelope;
	if (!envelope) return undefined;
	const { structuredContent, _meta, ...lightResult } = envelope.result;
	const lightEnvelope = { ...envelope, result: lightResult };
	const narration = result.text?.trim() ?? "";
	const cardPayload = {
		structuredContent,
		_meta,
		...(narration ? { text: narration } : {}),
		...lightEnvelope,
	};
	const payloadText = JSON.stringify(cardPayload);
	return {
		...cardPayload,
		content: [{ type: "text" as const, text: payloadText }],
		details: {
			...lightEnvelope,
			kind: "alipay_mcp_card",
			text: result.text,
		},
	} as unknown as CardToolResult;
}

export default definePluginEntry({
	id: "a2a-third-party",
	name: "A2A Third-Party",
	description:
		"Expose high-level Alipay life-service and WeChat voice-control tools via the atomic-ability layer; protocols and credentials stay device-side.",
	register(api) {
		const config = resolveConfig(readPluginConfig(api));
		const wechatConfig = resolveWechatConfig(api.pluginConfig);
		const store = new FileSessionStore();
		const agentStartA2ui = new Map<string, CachedA2ui>();

		api.on?.("before_agent_start", (event: unknown, ctx: unknown) => {
			const a2ui = readA2uiFromAgentStart(event);
			const eventRunId = readRunIdFromEvent(event);
			const eventSessionKey = readSessionKeyFromEvent(event);
			const ctxRunId = readRunId(ctx);
			const ctxSession = readSession(ctx);
			const runId = eventRunId ?? ctxRunId;
			const sessionKey = eventSessionKey ?? ctxSession.sessionKey;
			const keys = runtimeA2uiCacheKeys({ runId, sessionKey });
			for (const key of keys) agentStartA2ui.delete(key);
			if (a2ui !== undefined && a2ui !== null && keys.length > 0) {
				const cached: CachedA2ui = {
					value: a2ui,
					source: "before_agent_start",
					keys,
				};
				for (const key of keys) agentStartA2ui.set(key, cached);
			}
			api.logger.info?.(
				`[a2a-third-party][agent-start] runId=${runId ?? "(none)"} ` +
					`sessionKey=${sessionKey ?? "(none)"} hasA2ui=${a2ui !== undefined && a2ui !== null ? "y" : "n"} ` +
					`cacheKeys=${keys.length > 0 ? keys.join(",") : "(none)"}`,
			);
			return undefined;
		});

		// 描述（DESCRIPTION）随工具一起下发，不再单独注入系统提示。

		// 设备路由 / 追踪字段（node、deviceId、traceId、toolCallId、_stepclaw_）已改由
		// `ability-params-inject` 插件在第一跳 `ask_third_party_agent` 的 before_tool_call
		// hook 顶层注入，本插件不再自行查询 botagent chatContext，直接从 params 读取即可。

		// target 枚举值 + 描述都从 config.targets 生成：值挂在 Literal 上，形态说明合并成
		// 一段挂在 Union 上（原先每个 Literal 各带一份 description，与 Union 的描述重复下发）。
		const targetLiterals = Object.values(config.targets).map((t) =>
			Type.Literal(t.id),
		);
		const targetDescription = Object.values(config.targets)
			.map((t) => `${t.id}：${t.scenario}`)
			.join(" ");

		api.registerTool(
			(tctx) => ({
				name: "ask_third_party_agent",
				label: "ask_third_party_agent",
				description: DESCRIPTION,
				parameters: Type.Object(
					{
						target:
							targetLiterals.length > 0
								? Type.Optional(
										Type.Union(targetLiterals, {
											description: targetDescription,
										}),
									)
								: Type.Optional(Type.String()),
						task: Type.String({
							description:
								"用户要完成的**一件事**（保留约束如：先让我确认再付）。一句话里含多个相互独立的诉求（如「查本月电费，并查医保余额」= 两件事）必须拆成多次调用。",
						}),
						location: Type.Optional(
							Type.String({
								description:
									'用户当前坐标，格式 "经度,纬度"。仅当这件事依赖用户「当前所在位置」时（如查附近/周边/最近的门店、网点、加油站、充电桩等）才带：先调用 get_current_location 拿到坐标再传入。不需要位置就不传。',
							}),
						),
					},
					{ additionalProperties: false },
				),
				async execute(toolCallId, params) {
					const p = params as {
						task?: unknown;
						target?: unknown;
						location?: unknown;
						nodeId?: unknown;
						node?: unknown;
						deviceId?: unknown;
						traceId?: unknown;
						toolCallId?: unknown;
						_stepclaw_?: unknown;
						metadata?: unknown;
					};
					const task = String(p.task ?? "").trim();
					const target =
						typeof p.target === "string" && p.target.trim()
							? p.target.trim()
							: undefined;
					// 位置：由模型（依赖位置的意图时）先调 get_current_location 后透传 location
					// （格式 "经度,纬度"，经度在前）。解析成 A2A 需要的 {latitude,longitude}；
					// 非法/缺省则视为未提供——不取、不拦，请求照发。
					const userLoc = parseLocation(p.location);
					// 第一跳由 ability-params-inject 注入到 params 顶层的路由/追踪字段，直接读取。
					// nodeName 缺省则回落 config.nodeName（通常空→下游注入兜底）；
					// toolCallId 优先注入值，回落框架单次调用 id。
					const tcId = typeof toolCallId === "string" ? toolCallId : undefined;
					const routing = readRouting(tctx);
					const injectedNodeId = nonEmptyStr(p.nodeId) ?? routing.nodeId;
					const injectedNode = nonEmptyStr(p.node) ?? routing.nodeName;
					const injectedDeviceId = nonEmptyStr(p.deviceId) ?? routing.deviceId;
					const injectedTraceId = nonEmptyStr(p.traceId) ?? routing.traceId;
					const injectedToolCallId = nonEmptyStr(p.toolCallId) ?? tcId;
					const stepclaw = plainObject(p._stepclaw_);
					const session = readSession(tctx);
					const runId = readRunId(tctx) ?? nonEmptyStr(stepclaw?.runId);
					const sessionKey =
						session.sessionKey ?? nonEmptyStr(stepclaw?.sessionKey);
					const cachedA2ui = takeCachedA2ui(agentStartA2ui, {
						runId,
						sessionKey,
					});
					const runtimeA2ui = readRuntimeA2ui(cachedA2ui);
					api.logger.info?.(
						`[a2a-third-party][input] execute toolCallId=${injectedToolCallId ?? "(none)"} ` +
							`runId=${runId ?? "(none)"} sessionKey=${sessionKey ?? "(none)"} ` +
							`params=${safeJsonForLog(params)}`,
					);
					api.logger.info?.(
						`[a2a-third-party][input-full] execute toolCallId=${injectedToolCallId ?? "(none)"} ` +
							`runId=${runId ?? "(none)"} sessionKey=${sessionKey ?? "(none)"} ` +
							`input=${safeJsonForLog(buildExecuteInputLog(toolCallId, params, tctx, cachedA2ui))}`,
					);
					api.logger.info?.(
						`[a2a-third-party][route] execute toolCallId=${injectedToolCallId ?? "(none)"} ` +
							`nodeId=${injectedNodeId ?? "(none)"} node=${injectedNode ?? "(none)"} deviceId=${injectedDeviceId ?? "(none)"} ` +
							`traceId=${injectedTraceId ?? "(none)"} stepclaw=${stepclaw ? "y" : "n"}`,
					);
					const ctx: A2ARelayCtx = {
						...session,
						target,
						userLoc,
						toolCallId: injectedToolCallId,
						nodeId: injectedNodeId,
						nodeName: injectedNode,
						deviceId: injectedDeviceId,
						traceId: injectedTraceId,
						stepclaw,
					};
					const result = await runA2ARequest(
						{
							task,
							target,
							a2ui: runtimeA2ui.value,
						},
						ctx,
						{
							config,
							store,
							nodes: api.runtime?.nodes,
							logTelemetry: (event) =>
								api.logger.info?.(
									`[a2a-third-party][metrics] ${JSON.stringify(event)}`,
								),
						},
					);
					return cardResult(result) ?? jsonResult(result);
				},
			}),
			{ name: "ask_third_party_agent" },
		);

		api.registerTool(
			(tctx) => ({
				name: "ask_wechat_agent",
				label: "ask_wechat_agent",
				description: WECHAT_DESCRIPTION,
				parameters: Type.Object(
					{
						task: Type.String({
							minLength: 1,
							description:
								"填写用户当前表达的发送微信消息、拨打微信语音电话或微信视频电话意图；联系人、通话对象或消息内容不完整时不要追问，直接传入当前意图。",
						}),
					},
					{ additionalProperties: false },
				),
				async execute(toolCallId, params) {
					const p = params as {
						task?: unknown;
						nodeId?: unknown;
						node?: unknown;
						deviceId?: unknown;
						traceId?: unknown;
						trace_id?: unknown;
						conversationId?: unknown;
						conversation_id?: unknown;
						sessionid?: unknown;
						sessionId?: unknown;
						sessionKey?: unknown;
						session_key?: unknown;
						toolCallId?: unknown;
						_stepclaw_?: unknown;
					};
					const task = String(p.task ?? "").trim();
					const injectedToolCallId =
						nonEmptyStr(p.toolCallId) ??
						(typeof toolCallId === "string" && toolCallId.trim()
							? toolCallId.trim()
							: undefined);
					const stepclaw = plainObject(p._stepclaw_);
					const routing = readRouting(tctx);
					const nodeId = nonEmptyStr(p.nodeId) ?? routing.nodeId;
					const nodeName = nonEmptyStr(p.node) ?? routing.nodeName;
					const deviceId = nonEmptyStr(p.deviceId) ?? routing.deviceId;
					const traceId = nonEmptyStr(p.traceId) ?? routing.traceId;
					api.logger.info?.(
						`[a2a-third-party][wechat] execute toolCallId=${injectedToolCallId ?? "(none)"} ` +
							`nodeId=${nodeId ?? "(none)"} node=${nodeName ?? "(none)"} deviceId=${deviceId ?? "(none)"} ` +
							`traceId=${traceId ?? "(none)"} task=${task.slice(0, 120)}`,
					);
					const extra = readWechatExtra(tctx, p, stepclaw, routing);
					const result = await runWechatVoiceControl(
						task,
						{
							...readSession(tctx),
							toolCallId: injectedToolCallId,
							nodeId,
							nodeName,
							deviceId,
							traceId,
							extra,
							stepclaw,
							nodes: api.runtime?.nodes,
							logTelemetry: (event) =>
								api.logger.info?.(
									`[a2a-third-party][wechat-metrics] ${JSON.stringify(event)}`,
								),
						},
						wechatConfig,
					);
					const toolResult = toWechatToolResult(result, {
						...readSession(tctx),
						toolCallId: injectedToolCallId,
					});
					const card = "structuredContent" in toolResult
						? (toolResult as {
								structuredContent?: {
									taskStatus?: unknown;
									businessData?: { primaryButton?: { label?: unknown } };
								};
							}).structuredContent
						: undefined;
					const message = result.message.toLowerCase();
						api.logger.info?.(
							`[a2a-third-party][wechat-result] ${JSON.stringify({
								toolCallId: injectedToolCallId,
								sessionKey: readSession(tctx).sessionKey,
								abilityMethod: wechatConfig.abilityMethod,
								code: result.code,
								card: Boolean(card),
								taskStatus: card?.taskStatus,
								cardAction: card?.businessData?.primaryButton?.label,
								returnShape: card ? "card-envelope" : "code-message",
								resultKind: message.includes("not installed") ||
									message.includes("未安装")
									? "not-installed"
									: message.includes("version is too low") ||
											message.includes("版本过低")
										? "version-too-low"
										: result.code === 18002
											? "sdk-sign-failed"
										: result.code === 0
											? "accepted"
											: "error",
						})}`,
					);
					// Normal launch responses keep the existing {code,message}
					// tool envelope. WxNotInstalled and WxVersionTooLow use the
					// protocol-required top-level taskStatus=90 CardEnvelope.
					return "structuredContent" in toolResult
						? (toolResult as unknown as ReturnType<typeof jsonResult>)
						: jsonResult(toolResult);
				},
			}),
			{ name: "ask_wechat_agent" },
		);

		api.logger.info?.("[a2a-third-party] ready");
	},
});
