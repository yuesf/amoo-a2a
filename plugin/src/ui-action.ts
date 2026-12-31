// 上行交互：用户在对话内渲染的 A2UI 卡片上操作后，把事件经**同一条**原子能力通道
// 回传给支付宝，拿增量 A2UI 数据局部刷新卡片。
//
// 与 runA2ARelay 的差异只有「组装什么报文」：这里的 message.parts 是 A2UI 事件 data part，
// 不是用户 query 的 text part。透传 / 解析 / 出卡 / 错误映射全部复用同一套。

import {
	aiPayResultPart,
	filterA2uiFrames,
	functionResponsePart,
	pickSurfaceId,
	type UiActionInput,
	uiActionPart,
} from "./a2ui.js";
import {
	convertA2uiFrames,
	pickConvertedSurfaceId,
	type A2uiFetch,
	type A2uiConversionResponse,
} from "./a2ui-converter.js";
import { collectFrames, rawToText, type A2APart } from "./a2a-frames.js";
import { pickUplinkSkeleton, type UplinkSkeleton } from "./uplink.js";
import {
	type AlipayAbaoJsonRpcEnvelope,
	buildAlipayAbaoJsonRpcEnvelope,
	buildAbaoFallbackItems,
	newAlipayAbaoTaskId,
} from "./alipay-abao-card.js";
import {
	type AlipayMcpTemplateType,
	type AlipayMcpJsonRpcEnvelope,
	buildAlipayMcpJsonRpcEnvelope,
	newAlipayMcpTaskId,
	pickMcpAppLink,
} from "./alipay-mcp-card.js";
import { missingRequiredMeta } from "./codec.js";
import type { Config, TargetConfig } from "./config.js";
import {
	type A2ARelayCtx,
	type A2ARelayDeps,
	resolveContextId,
} from "./pipeline.js";
import { getProfile } from "./profiles.js";
import {
	errorLabel,
	friendlyError,
	isNotInstalled,
	isNotLoggedIn,
	mapAppFunctionError,
	NOT_INSTALLED_TEXT,
	NOT_LOGGED_IN_TEXT,
} from "./route.js";
import { FileSessionStore } from "./session-store.js";
import { errCode, invokeToolLayer, isOk, TRANSPORT_ERR } from "./transport.js";

/** 上行交互的协议形状——按钮、端能力回调、支付完成结果。 */
export type UiActionKind = "action" | "functionResponse" | "aiPayResult";

/** metadata.AgenUIV：上行 A2UI 协议版本，取自联调确认的报文。 */
const AGENUI_VERSION = "0.1";

export interface UiActionRequest {
	/** 渠道 id；必须是配置了 a2uiCard 的渠道 */
	target: string;
	kind: UiActionKind;
	surfaceId?: string;
	sourceComponentId?: string;
	functionCallId?: string;
	eventName?: string;
	context?: Record<string, unknown>;
	value?: unknown;
	/** 用户点击的真实时刻（ms），端侧给；优先于 now */
	timestamp?: number;
	/** part.metadata 的业务字段（itemId / upload…），端侧给，云侧原样搬 */
	partMetadata?: Record<string, unknown>;
	/** 气泡文案（端侧按钮文案，如「帮我下单」）；有值则随上行多带一个 text part */
	displayText?: string;
	/** 调用方已能按上屏文案判断交互阶段时，显式指定返回卡片模板。 */
	resultTemplateType?: AlipayMcpTemplateType;
	/** 端侧原样回传的下行 clickContext；其 transport.contextId 是支付宝侧权威业务会话 id */
	clickContext?: Record<string, unknown>;
	/** 注入时钟，便于测试可复现 */
	now?: number;
}

export interface UiActionResult {
	text: string;
	mcpCardEnvelope?: AlipayMcpJsonRpcEnvelope;
	cardEnvelope?: AlipayMcpJsonRpcEnvelope | AlipayAbaoJsonRpcEnvelope;
}

/** 该渠道不支持对话内卡片交互时的提示（配置错/模型选错渠道）。 */
export const UI_ACTION_UNSUPPORTED_TEXT =
	"这个渠道不支持在对话内点按卡片，请换用支持对话内闭环的渠道。";
/** 拿不到 surfaceId：定位不到要操作哪张卡，直接让模型补齐而不是瞎发。 */
export const UI_ACTION_NO_SURFACE_TEXT =
	"没能定位到要操作的卡片，请先重新获取卡片再试。";

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function uuid(): string {
	return globalThis.crypto?.randomUUID
		? globalThis.crypto.randomUUID()
		: `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}

/**
 * 组装上行 A2A 报文。与 codec.buildPayload 同构（同 envelope / token 落点），
 * 只把 parts 换成 A2UI 事件 part；history 不带（上行是卡片事件，不是新一轮对话）。
 *
 * 报文骨架（id / messageId / method / partKind / mimeType / dataVersion）优先取端侧
 * 回传的 clickContext.uplink —— 那是云侧下行时预生成的，实测下行包与上行报文里的
 * id/messageId 逐字符相同；云侧自己造新 messageId 会让支付宝对不上这次点击属于哪条下行消息。
 */
export function buildUiActionPayload(
	cfg: TargetConfig,
	input: {
		kind: UiActionKind;
		action: UiActionInput;
		contextId?: string;
		messageId: string;
		/** 端侧按钮文案；有值则在事件 part 前多带一个 text part */
		displayText?: string;
		/** 端侧回传的上行骨架 */
		skeleton?: UplinkSkeleton;
		/** metadata.position；上行恒定带该键，无值给空串（与联调报文一致） */
		userLoc?: { latitude: string; longitude: string };
	},
): Buffer {
	const skeleton = input.skeleton ?? {};
	const method =
		skeleton.method ??
		cfg.method ??
		(cfg.streaming === false ? "message/send" : "message/stream");
	const eventPart =
		input.kind === "aiPayResult"
			? aiPayResultPart(input.action)
			: input.kind === "functionResponse"
				? functionResponsePart(input.action)
				: uiActionPart(input.action);
	// 气泡文案随上行带给支付宝，与端侧展示一致（截图里点「帮我下单」后会出现同文案气泡）。
	// text 只放端侧给的按钮文案这类**描述性**内容：业务语义由后面的 A2UI 事件承载，
	// 两者同帧时下游以谁为准协议文档没定义，把 text 限死在描述性文案能把歧义降到最小。
	const displayText =
		input.kind === "aiPayResult" ? undefined : input.displayText?.trim();
	const parts: A2APart[] = displayText
		? [{ kind: "text", text: displayText }, eventPart]
		: [eventPart];
	const message: Record<string, unknown> = {
		kind: "message",
		messageId: skeleton.messageId ?? input.messageId,
		...(input.contextId ? { contextId: input.contextId } : {}),
		...(skeleton.taskId || input.kind !== "aiPayResult"
			? { taskId: skeleton.taskId ?? "" }
			: {}),
		role: "user",
		parts,
	};
	// 原始上行的 message metadata（如 traceId）要原样保留；云侧只补协议必需字段
	// （agentId / url / position / AgenUIV / token）。下行用的 source / callerTaskId 不进上行——
	// callerTaskId 仍用于本地出卡，见 runA2AUiAction。
	const upstreamPosition = isRecord(skeleton.metadata?.position)
		? skeleton.metadata.position
		: undefined;
	const metadata: Record<string, unknown> = {
		...(skeleton.metadata ?? {}),
		agentId: cfg.agentId,
		url: cfg.url,
		position: input.userLoc ??
			upstreamPosition ?? { latitude: "", longitude: "" },
		AgenUIV: skeleton.metadata?.AgenUIV ?? AGENUI_VERSION,
	};
	const envelope = {
		jsonrpc: "2.0",
		id: skeleton.id ?? `req-${uuid()}`,
		method,
	};
	const payload: Record<string, unknown> =
		cfg.wrapParams === false
			? { ...envelope, message, metadata }
			: { ...envelope, params: { message, metadata } };
	setTokenPlaceholder(payload, cfg);
	return Buffer.from(JSON.stringify(payload), "utf8");
}

/** 与 codec.setByPath 同语义的最小实现（避免为一处调用导出内部工具）。 */
function setTokenPlaceholder(
	payload: Record<string, unknown>,
	cfg: TargetConfig,
): void {
	const keys = cfg.tokenPlaceholderPath.split(".").filter(Boolean);
	if (keys.length === 0) return;
	let cur: Record<string, unknown> = payload;
	for (let i = 0; i < keys.length - 1; i++) {
		const key = keys[i];
		if (typeof cur[key] !== "object" || cur[key] === null) cur[key] = {};
		cur = cur[key] as Record<string, unknown>;
	}
	cur[keys[keys.length - 1]] = cfg.tokenPlaceholder;
}

export async function runA2AUiAction(
	req: UiActionRequest,
	ctx: A2ARelayCtx,
	deps: A2ARelayDeps,
): Promise<UiActionResult> {
	const { config } = deps;
	const store = deps.store ?? new FileSessionStore();
	const sessionKey = ctx.sessionKey ?? "";
	const telemetry = deps.logTelemetry ?? (() => {});

	const targetCfg: TargetConfig | undefined = config.targets[req.target];
	if (!targetCfg?.a2uiCard) {
		telemetry({
			sessionKey,
			stage: "ui-action",
			errorLabel: "unsupported_target",
			modelTarget: req.target,
			availableTargets: a2uiTargets(config),
		});
		return { text: UI_ACTION_UNSUPPORTED_TEXT };
	}

	const missing = missingRequiredMeta(targetCfg);
	if (missing.length > 0) {
		telemetry({
			sessionKey,
			target: req.target,
			stage: "ui-action",
			missingMeta: missing,
			errorLabel: errorLabel(TRANSPORT_ERR),
		});
		return { text: friendlyError(TRANSPORT_ERR) };
	}

	// 报文骨架：云侧下行时预生成、经 clickContext 下发、端侧原样回传的那批字段。
	const skeleton = pickUplinkSkeleton(req.clickContext);
	// 本地 session 的 key：始终用我们自己解析的 contextId（客户端权威）。端侧回传的
	// 支付宝 contextId 不能拿来当 key —— session 是按前者落盘的，换个 key 就读不到
	// 已落下的 surfaceId，卡片定位会静默失效。
	const sessionContextId = resolveContextId(ctx, sessionKey, store);
	// 报文里的 contextId：端侧回传了就以它为准，那是支付宝侧权威业务会话 id；
	// 服务端据此把事件归到同一业务会话（接入文档 §3.4 要点）。
	const wireContextId = skeleton.contextId ?? sessionContextId;
	// surfaceId：端侧/模型显式给的优先；缺省回落 session 里落下的最近一张卡。
	const surfaceId =
		req.surfaceId?.trim() ||
		(sessionContextId
			? store.loadSession(sessionContextId)?.surfaceId
			: undefined);
	if (!surfaceId && req.kind !== "aiPayResult") {
		telemetry({
			sessionKey,
			target: req.target,
			stage: "ui-action",
			errorLabel: "no_surface_id",
		});
		return { text: UI_ACTION_NO_SURFACE_TEXT };
	}

	const profile = getProfile(targetCfg.profile);
	// callerTaskId 只用于本地出卡的 taskId，不再进上行 metadata（联调报文里没有）。
	const callerTaskId = newAlipayMcpTaskId(req.now);
	const messageId = ctx.toolCallId?.trim() || `msg-${uuid()}`;
	const payload = buildUiActionPayload(targetCfg, {
		kind: req.kind,
		action: {
			surfaceId,
			sourceComponentId: req.sourceComponentId,
			functionCallId: req.functionCallId,
			eventName: req.eventName,
			context: req.context,
			value: req.value,
			// 端侧上传的点击时刻优先：云侧本地时钟不是用户真实点击的那一刻。
			now: req.timestamp ?? req.now,
			partMetadata: req.partMetadata,
			mimeType: skeleton.mimeType,
			dataVersion: skeleton.dataVersion,
		},
		contextId: wireContextId,
		messageId,
		displayText: req.displayText,
		skeleton,
		userLoc: ctx.userLoc,
	});

	telemetry({
		sessionKey,
		target: req.target,
		stage: "ui-action",
		kind: req.kind,
		surfaceId,
		sourceComponentId: req.sourceComponentId,
		eventName: req.eventName,
		callerTaskId,
		// 联调要能一眼看出报文里的 contextId 是端侧回传的权威值还是我们自己回落的，
		// 以及有没有多带 text part——两者都直接影响支付宝怎么归会话、怎么理解本次事件。
		contextIdSource: skeleton.contextId ? "clickContext" : "session",
		...(skeleton.taskId ? { wireTaskId: skeleton.taskId } : {}),
		...(skeleton.frameTaskId ? { frameTaskId: skeleton.frameTaskId } : {}),
		hasDisplayText: !!req.displayText?.trim(),
	});

	const raw = await invokeToolLayer(payload, {
		toolCallId: ctx.toolCallId,
		sessionId: ctx.sessionId,
		sessionKey: ctx.sessionKey,
		timeout: config.timeout,
		relayMethod: targetCfg.relayMethod,
		target: req.target,
		relayTarget: targetCfg.relayTarget,
		appPackageName: targetCfg.packageName,
		appProductVersion: targetCfg.productVersion,
		nodeName: ctx.nodeName?.trim() || config.nodeName,
		nodeId: ctx.nodeId,
		deviceId: ctx.deviceId,
		traceId: ctx.traceId,
		stepclaw: ctx.stepclaw,
		gatewayTimeoutMs: config.gatewayTimeoutMs ?? config.timeout + 30_000,
		cliExecutor: deps.cliExecutor,
		nodes: deps.nodes,
		logTelemetry: telemetry,
	});

	if (!isOk(raw)) {
		const code = errCode(raw);
		if (raw.source === "appfunction") {
			const mapped = mapAppFunctionError(code);
			const text =
				code === 17108
					? "支付宝暂时无法办理这个请求。"
					: code === 17111
						? "支付宝上一个任务还在执行，请等待完成后再试。"
						: mapped.text;
			telemetry({
				sessionKey,
				stage: "ui-action",
				code,
				errorLabel: mapped.errorLabel,
				message: raw.message,
				debug: raw.debug,
			});
			return { text };
		}
		const notInstalled = isNotInstalled(code, raw.message);
		telemetry({
			sessionKey,
			stage: "ui-action",
			code,
			errorLabel: notInstalled ? "not_installed" : errorLabel(code),
			message: raw.message,
			debug: raw.debug,
		});
		return { text: notInstalled ? NOT_INSTALLED_TEXT : friendlyError(code) };
	}

	const parsed = profile.parse(raw);
	if (isNotLoggedIn(parsed.errorCode, parsed.errorMessage)) {
		telemetry({
			sessionKey,
			stage: "ui-action",
			errorLabel: "not_logged_in",
			errorCode: parsed.errorCode,
		});
		return { text: NOT_LOGGED_IN_TEXT };
	}

	const finalText = profile.narrate(parsed);
	const appLink = pickMcpAppLink(parsed.cards);
	if (req.target === "alipay_xui" && !parsed.a2ui && appLink) {
		const envelope = buildAlipayAbaoJsonRpcEnvelope({
			sessionId: ctx.sessionId,
			taskStatus: 2,
			appLink,
			items: buildAbaoFallbackItems(parsed.cards),
			taskId: newAlipayAbaoTaskId(req.now),
			text: finalText,
			...(targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}),
		});
		telemetry({
			sessionKey,
			target: req.target,
			stage: "abao-card",
			taskId: envelope.result.structuredContent.taskId,
			taskStatus: 2,
			cardCount: parsed.cards?.length ?? 0,
			deeplinkOnly: true,
		});
		return { text: finalText, cardEnvelope: envelope };
	}
	if (!parsed.a2ui && !appLink) {
		// 增量更新可能只回文案（如「已下单」）而不带卡片数据：不算错，如实回文案。
		telemetry({
			sessionKey,
			target: req.target,
			stage: "ui-action",
			errorLabel: "no_a2ui_payload",
			status: parsed.status,
		});
		return { text: finalText };
	}

	let a2uiSurface: A2uiConversionResponse | undefined;
	// 与首轮请求一致：转换接口只接收含 A2UI data part 的帧。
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
					target: req.target,
					stage: "a2ui-convert",
					messageCount: a2uiSurface.messages.length,
				});
			} else if (!config.a2uiConvertBotToken?.trim()) {
				telemetry({
					sessionKey,
					target: req.target,
					stage: "a2ui-convert",
					errorLabel: "missing_bot_token",
				});
			}
		} catch (error) {
			telemetry({
				sessionKey,
				target: req.target,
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
		taskId: callerTaskId,
		text: finalText,
		templateType: req.resultTemplateType,
		now: req.now,
		...(targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}),
	});
	// 增量数据可能新建了 surface（如下单卡换成购后卡）：刷新 session 里的 surfaceId。
	const nextSurfaceId =
		pickConvertedSurfaceId(a2uiSurface) ??
		pickSurfaceId(parsed.a2ui) ??
		surfaceId;
	if (sessionContextId && sessionKey) {
		const record = store.loadSession(sessionContextId);
		if (record) store.saveSession({ ...record, surfaceId: nextSurfaceId });
	}
	telemetry({
		sessionKey,
		target: req.target,
		stage: "ui-action",
		taskId: envelope.result.structuredContent.taskId,
		taskStatus: 2,
		hasA2ui: !!parsed.a2ui,
		a2uiDatas: parsed.a2ui?.datas.length ?? 0,
		surfaceId: nextSurfaceId,
	});
	return { text: finalText, mcpCardEnvelope: envelope, cardEnvelope: envelope };
}

/** 支持对话内卡片交互的渠道 id 列表（= 配了 a2uiCard 的 target）。 */
export function a2uiTargets(config: Config): string[] {
	return Object.values(config.targets)
		.filter((t) => t.a2uiCard)
		.map((t) => t.id);
}
