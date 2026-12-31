// 可测的 execute 核心：路由→组装→透传→解析→落 session→转述。
// index.ts 的 execute 只是用真实依赖调用本函数。

import {
	type AlipayAbaoJsonRpcEnvelope,
	buildAbaoFallbackItems,
	buildAlipayAbaoJsonRpcEnvelope,
	newAlipayAbaoTaskId,
	pickAbaoAppLink,
} from "./alipay-abao-card.js";
import {
	type AlipayMcpJsonRpcEnvelope,
	buildAlipayMcpJsonRpcEnvelope,
	buildMcpFallbackItems,
	newAlipayMcpTaskId,
	pickMcpAppLink,
} from "./alipay-mcp-card.js";
import { collectFrames, rawToText } from "./a2a-frames.js";
import { filterA2uiFrames, pickSurfaceId } from "./a2ui.js";
import {
	convertA2uiFrames,
	pickConvertedSurfaceId,
	type A2uiConversionResponse,
	type A2uiFetch,
} from "./a2ui-converter.js";
import { buildCardEnvelope, type CardRenderEnvelope } from "./card-envelope.js";
import { type BuildInput, missingRequiredMeta } from "./codec.js";
import type { CardData } from "./codec.js";
import type { Config } from "./config.js";
import {
	buildLifeServiceCard,
	type LifeServiceCard,
} from "./life-service-card.js";
import { getProfile } from "./profiles.js";
import {
	errorLabel,
	EXEC_FAILED_TEXT,
	friendlyError,
	isNotInstalled,
	isNotLoggedIn,
	mapAppFunctionError,
	NEED_MORE_INFO_TEXT,
	NOT_INSTALLED_TEXT,
	NOT_LOGGED_IN_TEXT,
	resolveTarget,
	TRIGGERED_PENDING_RESULT_TEXT,
	UNCLEAR,
} from "./route.js";
import {
	FileSessionStore,
	mergeTurns,
	type SessionStore,
} from "./session-store.js";
import {
	errCode,
	type AbilityCliExecutor,
	invokeToolLayer,
	isOk,
	TRANSPORT_ERR,
} from "./transport.js";
import type { NodesInvokeRuntime, NodesRuntimeLike } from "./nodes-invoke.js";

export interface A2ARelayCtx {
	sessionId?: string;
	sessionKey?: string;
	/** 模型选的 target（渠道 id）；缺省则 resolveTarget 走关键词兜底 */
	target?: string;
	toolCallId?: string;
	/** 上游按 runId 解析出的、带 device_id 的唯一 node 名；显式路由，避免多设备同名串错。
	 *  缺省回落 config.nodeName（通常空串→下游注入兜底）。 */
	nodeName?: string;
	/** 上游/ctx 注入的真实运行时节点 id（nodes.list 的 nodeId / Paired 表 ID 列）。 */
	nodeId?: string;
	/** 第一跳注入的设备 id（诊断/透传给第二跳请求）。 */
	deviceId?: string;
	/** 第一跳注入的 traceId（透传给第二跳请求，串联链路）。 */
	traceId?: string;
	/** 第一跳注入的 _stepclaw_（traceId/sessionKey/toolCallId），原样透传给第二跳请求。 */
	stepclaw?: Record<string, unknown>;
	/** 用户当前经纬度：依赖位置的意图时，由模型先调 get_current_location 后透传（见 index.ts）。
	 *  缺省即不带位置——不取、不拦，请求照发。 */
	userLoc?: { latitude: string; longitude: string };
	/** 端侧原始 A2A/A2UI 消息里的业务 metadata（如 xuiRoute 的 extInfo）。 */
	metadata?: Record<string, unknown>;
	/** 已按端侧 A2A/A2UI 上行要求组好的原始 payload；存在时跳过 profile.buildPayload。 */
	payloadOverride?: Buffer;
}

export interface A2ARelayDeps {
	config: Config;
	store?: SessionStore;
	/** ability-cli 命令执行器（测试注入 stub；生产走 defaultCliExecutor spawn） */
	cliExecutor?: AbilityCliExecutor;
	/** host 侧按 sessionKey 解析位置（可选、兜底）；模型未透传经纬度时回落到这里。 */
	resolveUserLocation?: (
		sessionKey: string,
	) => { latitude: string; longitude: string } | undefined;
	/** adapter / 端侧 nodes runtime（= api.runtime.nodes），第一跳 relay 经它下发 */
	nodes?: NodesRuntimeLike & Partial<NodesInvokeRuntime>;
	/** 测试注入的 HTTP 客户端；生产默认使用 globalThis.fetch。 */
	fetchImpl?: A2uiFetch;
	logTelemetry?: (event: Record<string, unknown>) => void;
}

export interface A2ARelayResult {
	text: string;
	cards?: CardData[];
	/** 支付宝成功返回链接时构建的 life_service 模板卡片；其余情况缺省 */
	lifeServiceCard?: LifeServiceCard;
	/** 卡片信封：由工具返回值直接承载，端侧读 structuredContent / _meta 自动渲染，云端不下发。
	 *  两种 templateType 共用：alipay_xui（支付宝阿宝）/ life_service（服务直达）。 */
	cardEnvelope?: CardRenderEnvelope<
		| AlipayAbaoJsonRpcEnvelope["result"]["structuredContent"]
		| AlipayMcpJsonRpcEnvelope["result"]["structuredContent"]
		| LifeServiceCard
	>;
	/** 旧 alipay_in_chat 对话内闭环卡片结果字段，保留给分发器与测试类型兼容。 */
	mcpCardEnvelope?: AlipayMcpJsonRpcEnvelope;
	/** 旧两跳下发字段已废弃，保留 undefined 兼容旧断言。 */
	cardFilePath?: string;
	cardRenderCommand?: string;
}

// target 未匹配时，把可用渠道列表甩回给模型让它按场景重选（决策权归模型）
function availableTargetsText(config: {
	targets: Record<string, { id: string; scenario: string }>;
}): string {
	const items = Object.values(config.targets)
		.map((t) => `${t.id}（${t.scenario}）`)
		.join("；");
	return items
		? `未匹配到合适的渠道。请按场景从以下可用渠道中选一个 target 后重试：${items}。`
		: "暂无可用渠道。";
}

// 业务侧失败状态：不回写 session，避免脏上下文
const DIRTY_STATUS = new Set(["failed", "rejected"]);
const ABAO_CARD_COMPLETED_TEXT = "已返回服务卡片，任务已完成。";

function uuid(): string {
	return globalThis.crypto?.randomUUID
		? globalThis.crypto.randomUUID()
		: `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}

function nowIso(): string {
	return new Date().toISOString();
}

/** 原始 A2A 明文概览（截断），仅调试日志用 */
function previewRaw(data: unknown, max = 800): string {
	const s = rawToText(data);
	return s.length > max ? `${s.slice(0, max)}…(${s.length})` : s;
}

export function resolveContextId(
	ctx: Pick<A2ARelayCtx, "sessionId">,
	sessionKey: string,
	store: SessionStore,
): string | undefined {
	const sessionId = ctx.sessionId?.trim();
	if (sessionId) return sessionId;
	const linkedContextId = sessionKey
		? store.resolveContextId(sessionKey)?.trim()
		: undefined;
	return linkedContextId || sessionKey || undefined;
}

export async function runA2ARelay(
	task: string,
	ctx: A2ARelayCtx,
	deps: A2ARelayDeps,
): Promise<A2ARelayResult> {
	const { config } = deps;
	const store = deps.store ?? new FileSessionStore();
	const sessionKey = ctx.sessionKey ?? "";
	const telemetry = deps.logTelemetry ?? (() => {});

	// ② 选 target（模型优先 + 关键词兜底）；都没辙 → 返回可用渠道给模型重选
	const target = resolveTarget(ctx.target, task, config);
	if (target === UNCLEAR) {
		// 未命中任何渠道：记模型给的 target + 任务概览，便于核对是路由词库缺失还是模型选错
		telemetry({
			sessionKey,
			stage: "route",
			errorLabel: "unclear_target",
			modelTarget: ctx.target,
			taskPreview: task.slice(0, 80),
			availableTargets: Object.keys(config.targets),
		});
		return { text: availableTargetsText(config) };
	}
	const targetCfg = config.targets[target];
	const profile = getProfile(targetCfg.profile);
	const isA2ui = Boolean(targetCfg.a2uiCard);
	const isAbao = Boolean(targetCfg.abaoCard);
	const callerTaskId = isA2ui
		? newAlipayMcpTaskId()
		: isAbao
			? newAlipayAbaoTaskId()
			: undefined;

	// 无条件必带 meta（agentId/url）守门：缺失=接入期配置错误，归一为「服务不可用」不外泄
	const missing = missingRequiredMeta(targetCfg);
	if (missing.length > 0) {
		telemetry({
			sessionKey,
			target,
			stage: "request",
			missingMeta: missing,
			errorLabel: errorLabel(TRANSPORT_ERR),
		});
		return { text: friendlyError(TRANSPORT_ERR) };
	}

	// ③ 组装
	// contextId（会话级，客户端权威）：由我们自己放入，不依赖服务端回填。用框架会话级 id
	//   （ctx.sessionId，/new /reset 时重置＝天然会话边界，整段会话内稳定）；sessionKey 兜底。
	//   同一会话每轮都传同一个 contextId，服务端据此关联多轮上下文。
	const contextId = resolveContextId(ctx, sessionKey, store);
	const priorTurns = contextId
		? store.loadSession(contextId)?.turns?.slice(-config.maxHistoryMessages)
		: undefined;
	// LBS 位置：由模型（依赖位置的意图时）先调 get_current_location 后透传经纬度到 ctx.userLoc；
	//   host 侧 resolver（可选、按 sessionKey）作兜底。任一有值即带进 metadata.position。
	//   取不到位置**不拦截**——请求照发（无 position），是否真需要由下游/模型决定。
	const userLoc =
		ctx.userLoc ??
		(sessionKey ? deps.resolveUserLocation?.(sessionKey) : undefined);
	telemetry({
		sessionKey,
		modelTarget: ctx.target,
		resolvedTarget: target,
		target,
		stage: "request",
		taskPreview: task.slice(0, 80),
		hasPosition: !!userLoc,
		posSource: ctx.userLoc ? "model" : userLoc ? "host" : "none",
		...(callerTaskId ? { callerTaskId } : {}),
	});
	// messageId（消息级）：直接用框架单次工具调用 id（toolCallId，天然唯一），无则回落随机。
	const messageId = ctx.toolCallId?.trim() || `msg-${uuid()}`;
	const buildInput: BuildInput = {
		task,
		contextId,
		turns: priorTurns,
		userLoc,
		metadata: ctx.metadata,
		messageId,
		callerTaskId,
	};
	const payload =
		ctx.payloadOverride ?? profile.buildPayload(targetCfg, buildInput);

	// 请求侧 schema 守门（仅记 telemetry，不阻断发送）
	if (profile.validateRequest) {
		let reqObj: unknown;
		try {
			reqObj = JSON.parse(payload.toString("utf8"));
		} catch {
			reqObj = undefined;
		}
		const v = profile.validateRequest(reqObj);
		if (!v.ok) {
			telemetry({
				sessionKey,
				stage: "request",
				profile: profile.id,
				schemaErrors: v.errors,
			});
		}
	}

	// ④ 透传
	const raw = await invokeToolLayer(payload, {
		toolCallId: ctx.toolCallId,
		sessionId: ctx.sessionId,
		sessionKey: ctx.sessionKey,
		timeout: config.timeout,
		relayMethod: targetCfg.relayMethod,
		target,
		relayTarget: targetCfg.relayTarget,
		appPackageName: targetCfg.packageName,
		appProductVersion: targetCfg.productVersion,
		// 上游按 runId 解析出的 device_id 限定 node 名优先；缺省回落 config（通常空→下游注入兜底）。
		nodeName: ctx.nodeName?.trim() || config.nodeName,
		// 第一跳（ability-params-inject）注入的路由/追踪字段，透传进第二跳
		// proxy_third_party_ability_alipay_life_service 的下发请求。
		nodeId: ctx.nodeId,
		deviceId: ctx.deviceId,
		traceId: ctx.traceId,
		stepclaw: ctx.stepclaw,
		gatewayTimeoutMs: config.gatewayTimeoutMs ?? config.timeout + 30_000,
		cliExecutor: deps.cliExecutor,
		nodes: deps.nodes,
		logTelemetry: telemetry,
	});
	// 17101（需补充信息，input-required）不是失败，是支付宝要用户补资料——当多轮交互处理，
	// 复用下方成功流程（parse→narrate→落 session），不在此拦截。其余非 0 视为失败。
	const isInputRequired =
		raw.source === "appfunction" && errCode(raw) === 17101;
	if (!isOk(raw) && !isInputRequired) {
		const code = errCode(raw);
		const triggeredButNoResult =
			code === TRANSPORT_ERR && raw.dispatched === true;
		const mcpNotInstalledCard = (): A2ARelayResult => {
			const envelope = buildAlipayMcpJsonRpcEnvelope({
				sessionId: ctx.sessionId,
				taskStatus: 1,
				taskId: callerTaskId,
				text: NOT_INSTALLED_TEXT,
				...(targetCfg.cardTaskTitle
					? { taskTitle: targetCfg.cardTaskTitle }
					: {}),
			});
			telemetry({
				sessionKey,
				target,
				stage: "mcp-card",
				...(callerTaskId ? { callerTaskId } : {}),
				taskId: envelope.result.structuredContent.taskId,
				taskStatus: 1,
				errorLabel: "not_installed",
			});
			return { text: NOT_INSTALLED_TEXT, mcpCardEnvelope: envelope };
		};
		const abaoNotInstalledCard = (): A2ARelayResult => {
			const envelope = buildAlipayAbaoJsonRpcEnvelope({
				sessionId: ctx.sessionId,
				taskStatus: 1,
				taskId: callerTaskId,
				text: NOT_INSTALLED_TEXT,
				...(targetCfg.cardTaskTitle
					? { taskTitle: targetCfg.cardTaskTitle }
					: {}),
			});
			telemetry({
				sessionKey,
				target,
				stage: "abao-card",
				...(callerTaskId ? { callerTaskId } : {}),
				taskId: envelope.result.structuredContent.taskId,
				taskStatus: 1,
				errorLabel: "not_installed",
			});
			return { text: NOT_INSTALLED_TEXT, cardEnvelope: envelope };
		};
		// 设备端 AppFunction 业务码（含 17001=未安装、17002=未登录…）：按码精准映射文案。
		// 与传输层 7001 靠 source 解耦，不再依赖 message 文本匹配。
		if (raw.source === "appfunction") {
			const mapped = mapAppFunctionError(code);
			const text = isA2ui
				? code === 17108
					? "支付宝暂时无法办理这个请求。"
					: code === 17111
						? "支付宝上一个任务还在执行，请等待完成后再试。"
						: mapped.text
				: mapped.text;
			telemetry({
				sessionKey,
				stage: "appfunction",
				code,
				errorLabel: mapped.errorLabel,
				message: raw.message,
				debug: raw.debug,
			});
			if (isA2ui && code === 17001) return mcpNotInstalledCard();
			if (isAbao && code === 17001) return abaoNotInstalledCard();
			if (triggeredButNoResult) return { text: TRIGGERED_PENDING_RESULT_TEXT };
			return { text };
		}
		// source==="transport"：node 连不上 / 工具层信封缺失 / host 执行失败，7001=TRANSPORT_ERR。
		// 未安装支付宝的旧兼容：端侧曾用 7001 + 含「安装」的 message 表达（新链路已归 appfunction 分支）。
		const notInstalled = isNotInstalled(code, raw.message);
		telemetry({
			sessionKey,
			stage: "transport",
			code,
			errorLabel: notInstalled ? "not_installed" : errorLabel(code),
			message: raw.message,
			debug: raw.debug,
		});
		if (isA2ui && notInstalled) return mcpNotInstalledCard();
		if (isAbao && notInstalled) return abaoNotInstalledCard();
		if (triggeredButNoResult) return { text: TRIGGERED_PENDING_RESULT_TEXT };
		return { text: notInstalled ? NOT_INSTALLED_TEXT : friendlyError(code) };
	}

	// ⑤ 解析 + 落 session
	// 响应侧 schema 守门（仅记 telemetry，仍走宽进解析以保持鲁棒）
	if (profile.validateResponse) {
		const v = profile.validateResponse(raw);
		if (!v.ok) {
			telemetry({
				sessionKey,
				stage: "response",
				profile: profile.id,
				schemaErrors: v.errors,
			});
		}
	}
	const parsed = profile.parse(raw);
	// 未登录支付宝：A2A 帧 error.code=105 / message=noLogin，给专用提示引导登录
	if (isNotLoggedIn(parsed.errorCode, parsed.errorMessage)) {
		telemetry({
			sessionKey,
			stage: "narrate",
			status: parsed.status,
			errorLabel: "not_logged_in",
			errorCode: parsed.errorCode,
			rawPreview: previewRaw(raw.data),
		});
		return { text: NOT_LOGGED_IN_TEXT };
	}
	// 落 session 以我们自己的 contextId（客户端权威）为 key，不用服务端回填值；
	// 仅业务成功/中间态才落（脏状态 failed/rejected 跳过，避免脏上下文）。
	if (contextId && sessionKey && !DIRTY_STATUS.has(parsed.status)) {
		// 端侧这一轮什么都没给（无文案且无卡片）时只续期 contextId，不把它写进 turns：
		// toA2AHistory 会摊成 {"role":"agent","parts":[{"kind":"text","text":""}]} 发给第三方，
		// 空回答污染上下文；重试场景下 userText 还与当前 task 完全重复（2026-08-28 queryStatus 帧）。
		// 「有卡无文案」（缴费 quickCard / 服务直达）是正常一轮，照常入 turns。
		const answered = !!parsed.text.trim() || (parsed.cards?.length ?? 0) > 0;
		const turns =
			parsed.turns ??
			(answered
				? mergeTurns(
						priorTurns,
						{ userText: task, agentText: parsed.text, messageId },
						config.maxHistoryMessages,
					)
				: (priorTurns ?? []));
		store.saveSession({
			version: 1,
			contextId,
			provider: target,
			lastMessageId: messageId,
			updatedAt: nowIso(),
			turns,
		});
		store.linkSessionKeyToContext(sessionKey, contextId);
	}
	// ⑤.5 终局转述前埋点：无论成功与否都带上 rawPreview + 计数，方便直接 grep 定位端侧
	//   究竟返回了什么（completed 但空文本/空卡的场景以前不打 rawPreview，只能靠猜）。
	const outcomeText = profile.narrate(parsed);
	// 17101/需补充信息：narrate 透传支付宝的补资料提示；若端侧没给具体提示（空文本），
	// 回落到统一引导语，避免把「需补充」错渲染成空回复。
	const finalText =
		parsed.status === "input-required" && !outcomeText.trim()
			? NEED_MORE_INFO_TEXT
			: outcomeText;
	telemetry({
		sessionKey,
		stage: "narrate",
		status: parsed.status,
		emptyText: !parsed.text,
		cardCount: parsed.cards?.length ?? 0,
		errorLabel:
			parsed.status === "completed"
				? undefined
				: `status_${parsed.status || "empty"}`,
		rawPreview: previewRaw(raw.data),
	});

	if (isA2ui && (!isAbao || ctx.payloadOverride)) {
		const appLink = pickMcpAppLink(parsed.cards);
		const fallbackItems = buildMcpFallbackItems(parsed.cards);
		if (isAbao && !parsed.a2ui && appLink) {
			const envelope = buildAlipayAbaoJsonRpcEnvelope({
				sessionId: ctx.sessionId,
				taskStatus: 2,
				appLink,
				items: buildAbaoFallbackItems(parsed.cards),
				taskId: newAlipayAbaoTaskId(),
				text: finalText,
				...(targetCfg.cardTaskTitle
					? { taskTitle: targetCfg.cardTaskTitle }
					: {}),
			});
			telemetry({
				sessionKey,
				target,
				stage: "abao-card",
				taskId: envelope.result.structuredContent.taskId,
				taskStatus: 2,
				cardCount: parsed.cards?.length ?? 0,
				deeplinkOnly: true,
			});
			return { text: finalText, cards: parsed.cards, cardEnvelope: envelope };
		}
		if (!parsed.a2ui && !appLink) {
			telemetry({
				sessionKey,
				target,
				stage: "mcp-card",
				errorLabel: "no_a2ui_payload",
				cardCount: parsed.cards?.length ?? 0,
			});
			return { text: finalText, cards: parsed.cards };
		}

		let a2uiSurface: A2uiConversionResponse | undefined;
		const frames = filterA2uiFrames(collectFrames(rawToText(raw.data)));
		if (parsed.a2ui && frames.length > 0) {
			try {
				a2uiSurface = await convertA2uiFrames(frames, {
					config,
					fetchImpl: deps.fetchImpl,
				});
				if (a2uiSurface) {
					telemetry({
						sessionKey,
						target,
						stage: "a2ui-convert",
						messageCount: a2uiSurface.messages.length,
					});
				} else if (!config.a2uiConvertBotToken?.trim()) {
					telemetry({
						sessionKey,
						target,
						stage: "a2ui-convert",
						errorLabel: "missing_bot_token",
					});
				}
			} catch (error) {
				telemetry({
					sessionKey,
					target,
					stage: "a2ui-convert",
					errorLabel: "conversion_failed",
					message: String(error),
				});
			}
		}

		const envelope = buildAlipayMcpJsonRpcEnvelope({
			sessionId: ctx.sessionId,
			taskStatus: 2,
			a2ui: parsed.a2ui,
			a2uiSurface,
			appLink,
			items: fallbackItems,
			taskId: callerTaskId,
			text: finalText,
			...(targetCfg.cardTaskTitle
				? { taskTitle: targetCfg.cardTaskTitle }
				: {}),
		});
		const surfaceId =
			pickConvertedSurfaceId(a2uiSurface) ?? pickSurfaceId(parsed.a2ui);
		if (contextId && sessionKey && surfaceId) {
			const record = store.loadSession(contextId);
			if (record) store.saveSession({ ...record, surfaceId });
		}
		telemetry({
			sessionKey,
			target,
			stage: "mcp-card",
			...(callerTaskId ? { callerTaskId } : {}),
			taskId: envelope.result.structuredContent.taskId,
			taskStatus: 2,
			hasA2ui: !!parsed.a2ui,
			a2uiDatas: parsed.a2ui?.datas.length ?? 0,
			...(surfaceId ? { surfaceId } : {}),
		});
		return { text: finalText, cards: parsed.cards, mcpCardEnvelope: envelope };
	}

	if (isAbao) {
		const appLink = pickAbaoAppLink(parsed.cards);
		const items = buildAbaoFallbackItems(parsed.cards);
		if (!appLink) {
			telemetry({
				sessionKey,
				target,
				stage: "abao-card",
				taskStatus: 0,
				errorLabel: "no_app_link",
				cardCount: parsed.cards?.length ?? 0,
				emptyText: !finalText.trim(),
			});
			// 支付宝阿宝任务的成功标志就是拿到 appLink（端侧据此渲染「去支付宝看」）。
			// 既无卡又无文案时不能原样返回 {text:"",cards:[]}——那是「ok:true 但信息量为零」，
			// 模型只能凭空编造结果（2026-08-28 端侧新 dataType==="queryStatus" 帧即此坑：
			// completed + 无 deeplink + 无 text，模型编出「功能暂时不可用，请手动操作」）。
			// 有文案则原样透传（端侧只回进度文案不出卡是正常态），仅空文案兜「可重试」口径。
			return {
				text: finalText.trim() ? finalText : EXEC_FAILED_TEXT,
				cards: parsed.cards,
			};
		}
		const completedByCard =
			parsed.status === "completed" && (parsed.cards?.length ?? 0) > 0;
		const cardText =
			completedByCard && !finalText.trim()
				? ABAO_CARD_COMPLETED_TEXT
				: finalText;
		const envelope = buildAlipayAbaoJsonRpcEnvelope({
			sessionId: ctx.sessionId,
			taskStatus: 2,
			appLink,
			items,
			taskId: callerTaskId,
			text: cardText,
			...(targetCfg.cardTaskTitle
				? { taskTitle: targetCfg.cardTaskTitle }
				: {}),
		});
		telemetry({
			sessionKey,
			target,
			stage: "abao-card",
			...(callerTaskId ? { callerTaskId } : {}),
			taskId: envelope.result.structuredContent.taskId,
			taskStatus: 2,
			completedByCard,
			shouldRetry: false,
		});
		return { text: cardText, cards: parsed.cards, cardEnvelope: envelope };
	}

	// ⑥ 转述 + 卡片（服务直达 life_service）
	//   与支付宝阿宝同一条通道：卡片信封放进工具返回值，端侧读 structuredContent / _meta 自动渲染。
	//   云端不再落盘 /tmp 也不再产出下发命令——那套「模型 exec 跑 nodes invoke」的两跳协议已废弃。
	const lifeServiceCard = buildLifeServiceCard(parsed, {
		sessionId: ctx.sessionId,
		...(targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}),
	});
	if (!lifeServiceCard) {
		telemetry({
			sessionKey,
			target,
			stage: "card",
			errorLabel: "no_card",
			cardCount: parsed.cards?.length ?? 0,
		});
		return { text: finalText, cards: parsed.cards };
	}
	const envelope = buildCardEnvelope({
		structuredContent: lifeServiceCard,
		text: finalText,
		fallbackText: lifeServiceCard.taskTitle,
	});
	telemetry({
		sessionKey,
		target,
		stage: "card",
		taskId: lifeServiceCard.taskId,
		templateType: lifeServiceCard.templateType,
	});
	return {
		text: finalText,
		cards: parsed.cards,
		lifeServiceCard,
		cardEnvelope: envelope,
	};
}
