// 可测的分流核心：按端侧上行包的有无，把一次工具调用分派到下行意图或上行事件。
// index.ts 的 execute 只负责读参数 + 用真实依赖调用本函数。
//
// 放独立文件而不是塞进 pipeline.ts：分流要同时调 runA2ARelay 与 runA2AUiAction，
// 而 ui-action.ts 已经依赖 pipeline.ts（取 A2ARelayCtx / resolveContextId），
// 反向引用会成环。

import type { A2ARelayCtx, A2ARelayDeps, A2ARelayResult } from "./pipeline.js";
import { resolveContextId, runA2ARelay } from "./pipeline.js";
import { normalizeTargetAlias } from "./route.js";
import { FileSessionStore } from "./session-store.js";
import { runA2AUiAction, type UiActionResult } from "./ui-action.js";
import { normalizeA2uiInput, readUplink } from "./uplink.js";

export interface A2ARequestInput {
	/** 用户要办的事；端侧直传这一轮填按钮文案（如「帮我下单」） */
	task: string;
	/** 模型选的渠道；带运行时注入的 A2UI 上行时优先走对话内闭环渠道 */
	target?: string;
	/** 端侧点按卡片的结构化事件；工具入口从运行时 A2UI 字段读取后传入。 */
	a2ui?: unknown;
}

interface A2uiCarrierInput {
	task: string;
	a2ui?: unknown;
}

interface NormalizedA2AInput extends A2uiCarrierInput {
	target?: string;
	a2uiSource?: string;
	a2uiWrapped?: boolean;
}

interface RelayA2uiMessage {
	task?: string;
	metadata?: Record<string, unknown>;
	payload?: Buffer;
}

interface RelayA2uiMetadata {
	paramsMetadata?: Record<string, unknown>;
	rootMetadata?: Record<string, unknown>;
}

interface RelayPayloadConfig {
	agentId: string;
	url: string;
}

function isExplicitA2uiCandidate(value: unknown): boolean {
	const params = (value as { params?: { message?: { parts?: unknown } } })
		?.params;
	if (
		!!value &&
		typeof value === "object" &&
		!Array.isArray(value) &&
		((value as { a2ui?: unknown }).a2ui !== undefined ||
			(value as { dataType?: unknown }).dataType === "aiPayResult")
	) {
		return true;
	}
	return (
		!!value &&
		typeof value === "object" &&
		!Array.isArray(value) &&
		(Array.isArray((value as { parts?: unknown }).parts) ||
			Array.isArray(params?.message?.parts))
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function uuid(): string {
	return globalThis.crypto?.randomUUID
		? globalThis.crypto.randomUUID()
		: `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}

function str(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function firstTextPart(parts: unknown): string | undefined {
	if (!Array.isArray(parts)) return undefined;
	for (const part of parts) {
		if (!isRecord(part) || part.kind !== "text") continue;
		const text = typeof part.text === "string" ? part.text.trim() : "";
		if (text) return text;
	}
	return undefined;
}

function relayMessageMetadata(
	paramsMetadata: Record<string, unknown> | undefined,
	rootMetadata: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
	const source = paramsMetadata ?? rootMetadata;
	if (!source) return undefined;
	const {
		AgenUIV: _agenUIV,
		agentId: _agentId,
		position: _position,
		url: _url,
		...rest
	} = source;
	return Object.keys(rest).length ? rest : undefined;
}

function relayRootAgenUIV(
	paramsMetadata: Record<string, unknown> | undefined,
	rootMetadata: Record<string, unknown> | undefined,
): unknown {
	return rootMetadata?.AgenUIV ?? paramsMetadata?.AgenUIV ?? "0.1";
}

function a2uiSceneType(raw: unknown): string | undefined {
	const normalized = normalizeA2uiInput(raw);
	if (!normalized || !isRecord(normalized.a2ui)) return undefined;
	const params = isRecord(normalized.a2ui.params)
		? normalized.a2ui.params
		: undefined;
	const paramsMetadata = isRecord(params?.metadata)
		? params.metadata
		: undefined;
	const rootMetadata = isRecord(normalized.a2ui.metadata)
		? normalized.a2ui.metadata
		: undefined;
	const metadata = paramsMetadata ?? rootMetadata;
	const extInfo = isRecord(metadata?.extInfo) ? metadata.extInfo : undefined;
	return str(extInfo?.sceneType) ?? str(metadata?.sceneType);
}

function buildRelayPayload(
	a2ui: Record<string, unknown>,
	message: Record<string, unknown>,
	metadata: RelayA2uiMetadata,
	cfg: RelayPayloadConfig,
	userLoc?: { latitude: string; longitude: string },
	contextId?: string,
): Buffer {
	const position = isRecord(metadata.rootMetadata?.position)
		? metadata.rootMetadata.position
		: (userLoc ?? { latitude: "", longitude: "" });
	const messageMetadata = relayMessageMetadata(
		metadata.paramsMetadata,
		metadata.rootMetadata,
	);
	const relayMessage =
		str(message.contextId) || !contextId
			? message
			: { ...message, contextId };
	const payload = {
		jsonrpc: str(a2ui.jsonrpc) ?? "2.0",
		id: str(a2ui.id) ?? `req-${uuid()}`,
		method: str(a2ui.method) ?? "message/send",
		params: {
			message: relayMessage,
			...(messageMetadata ? { metadata: messageMetadata } : {}),
		},
		metadata: {
			agentId: cfg.agentId,
			url: cfg.url,
			AgenUIV: relayRootAgenUIV(metadata.paramsMetadata, metadata.rootMetadata),
			position,
		},
	};
	return Buffer.from(JSON.stringify(payload), "utf8");
}

function extractRelayA2uiMessage(
	raw: unknown,
	cfg?: RelayPayloadConfig,
	userLoc?: { latitude: string; longitude: string },
	contextId?: string,
): RelayA2uiMessage | undefined {
	const normalized = normalizeA2uiInput(raw);
	if (!normalized || !isRecord(normalized.a2ui)) return undefined;
	const params = isRecord(normalized.a2ui.params)
		? normalized.a2ui.params
		: undefined;
	const message = isRecord(params?.message) ? params.message : undefined;
	const paramsMetadata = isRecord(params?.metadata)
		? params.metadata
		: undefined;
	const rootMetadata = isRecord(normalized.a2ui.metadata)
		? normalized.a2ui.metadata
		: undefined;
	const metadata = paramsMetadata ?? rootMetadata;
	if (!message || !Array.isArray(message.parts)) return undefined;
	const hasDataEvent = message.parts.some((part) => {
		if (!isRecord(part) || !isRecord(part.data)) return false;
		return !!(
			isRecord(part.data.action) ||
			isRecord(part.data.functionResponse) ||
			part.data.dataType === "aiPayResult"
		);
	});
	if (hasDataEvent) return undefined;
	const task = normalized.task ?? firstTextPart(message.parts);
	if (!task && !metadata) return undefined;
	return {
		task,
		metadata,
		...(cfg
			? {
					payload: buildRelayPayload(
						normalized.a2ui,
						message,
						{ paramsMetadata, rootMetadata },
						cfg,
						userLoc,
						contextId,
					),
				}
			: {}),
	};
}

function summarizeA2uiForTelemetry(raw: unknown): Record<string, unknown> {
	const inputType = Array.isArray(raw) ? "array" : typeof raw;
	let parseOk = raw === undefined || raw === null || typeof raw !== "string";
	let parsed = raw;
	if (typeof raw === "string") {
		const text = raw.trim();
		parseOk = false;
		if (text) {
			try {
				parsed = JSON.parse(text) as unknown;
				parseOk = true;
			} catch {
				parsed = undefined;
			}
		} else {
			parsed = undefined;
		}
	}
	if (!isRecord(parsed)) return { inputType, parseOk };
	const root = isRecord(parsed.a2ui) ? parsed.a2ui : parsed;
	const params = isRecord(root.params) ? root.params : undefined;
	const message = isRecord(params?.message) ? params.message : undefined;
	const parts = Array.isArray(message?.parts) ? message.parts : root.parts;
	const part = Array.isArray(parts) ? parts.find(isRecord) : undefined;
	const data = isRecord(part?.data) ? part.data : undefined;
	const action = isRecord(data?.action) ? data.action : undefined;
	const functionResponse = isRecord(data?.functionResponse)
		? data.functionResponse
		: undefined;
	const dataType =
		typeof data?.dataType === "string" ? data.dataType : undefined;
	const kind = action
		? "action"
		: functionResponse
			? "functionResponse"
			: dataType === "aiPayResult"
				? "aiPayResult"
				: undefined;
	return {
		inputType,
		parseOk,
		rootType: Array.isArray(root) ? "array" : typeof root,
		method: typeof root.method === "string" ? root.method : undefined,
		hasWrappedA2ui: isRecord(parsed.a2ui),
		hasMessageParts: Array.isArray(message?.parts),
		hasFlatParts: Array.isArray(root.parts),
		partKind: typeof part?.kind === "string" ? part.kind : undefined,
		dataType,
		kind,
	};
}

function normalizeExplicitA2uiCandidate(value: unknown):
	| (Pick<NormalizedA2AInput, "a2ui" | "a2uiWrapped"> & {
			target?: string;
			task?: string;
	  })
	| undefined {
	const normalized = normalizeA2uiInput(value);
	if (!normalized || !isExplicitA2uiCandidate(normalized.a2ui)) return undefined;
	return {
		a2ui: normalized.a2ui,
		target: normalized.target,
		task: normalized.task,
		a2uiWrapped: normalized.wrapped,
	};
}

function normalizeA2AInput(input: A2ARequestInput): NormalizedA2AInput {
	const normalized = normalizeExplicitA2uiCandidate(input.a2ui);
	if (normalized) {
		return {
			task: normalized.task ?? input.task,
			target: normalized.target ?? input.target,
			a2ui: normalized.a2ui,
			a2uiSource: "primary",
			a2uiWrapped: normalized.a2uiWrapped,
		};
	}

	return {
		task: input.task,
		target: input.target,
		a2ui: input.a2ui,
		a2uiSource: input.a2ui === undefined ? undefined : "primary_invalid",
	};
}

function pickA2uiTarget(
	inputTarget: string | undefined,
	deps: A2ARelayDeps,
): string | undefined {
	const ids = Object.values(deps.config.targets)
		.filter((target) => target.a2uiCard)
		.map((target) => target.id);
	const normalizedTarget = normalizeTargetAlias(inputTarget);
	if (normalizedTarget && deps.config.targets[normalizedTarget]?.a2uiCard) {
		return normalizedTarget;
	}
	if (deps.config.targets.alipay_xui?.a2uiCard) return "alipay_xui";
	return ids.length === 1 ? ids[0] : undefined;
}

function pickRoutedA2uiTarget(
	inputTarget: string | undefined,
	a2ui: unknown,
	deps: A2ARelayDeps,
): string | undefined {
	if (
		a2uiSceneType(a2ui) === "xuiRoute" &&
		deps.config.targets.alipay_xui?.a2uiCard
	) {
		return "alipay_xui";
	}
	return pickA2uiTarget(inputTarget, deps);
}

function isPaymentCompletedTask(task: string): boolean {
	const normalized = task.replace(/\s+/gu, "");
	return normalized.includes("已完成支付") || normalized.includes("支付完成");
}

/**
 * 分派一次调用。
 *
 * 分流只认上行包的协议魔数，不看「哪些字段有值」——两条链路的报文形状完全不同
 * （文本 text part vs A2UI 事件 part），猜错等于把用户的点击当成新一轮提问。
 */
export async function runA2ARequest(
	input: A2ARequestInput,
	ctx: A2ARelayCtx,
	deps: A2ARelayDeps,
): Promise<A2ARelayResult | UiActionResult> {
	const telemetry = deps.logTelemetry ?? (() => {});
	const store = deps.store ?? new FileSessionStore();
	const sessionKey = ctx.sessionKey ?? "";
	const normalizedInput = normalizeA2AInput(input);
	telemetry({
		stage: "uplink-parse",
		sessionKey: ctx.sessionKey,
		modelTarget: input.target,
		...(normalizedInput.target && normalizedInput.target !== input.target
			? { normalizedTarget: normalizedInput.target }
			: {}),
		...(normalizedInput.a2uiSource
			? { a2uiSource: normalizedInput.a2uiSource }
			: {}),
		...(normalizedInput.a2uiWrapped !== undefined
			? { a2uiWrapped: normalizedInput.a2uiWrapped }
			: {}),
		taskPreview: normalizedInput.task.slice(0, 80),
		...summarizeA2uiForTelemetry(normalizedInput.a2ui),
	});
	const a2uiTarget = pickRoutedA2uiTarget(
		normalizedInput.target,
		normalizedInput.a2ui,
		deps,
	);
	const parsed = readUplink(normalizedInput.a2ui, {
		target: a2uiTarget,
		task: normalizedInput.task,
	});
	if (parsed.errorLabel === "uplink_no_action") {
		const relayTarget = a2uiTarget;
		const relayCfg = relayTarget ? deps.config.targets[relayTarget] : undefined;
		const relayContextId = resolveContextId(ctx, sessionKey, store);
		const relayMessage = extractRelayA2uiMessage(
			normalizedInput.a2ui,
			relayCfg,
			ctx.userLoc,
			relayContextId,
		);
		if (relayMessage) {
			telemetry({
				sessionKey: ctx.sessionKey,
				stage: "uplink-relay",
				modelTarget: input.target,
				...(relayTarget && relayTarget !== input.target
					? { normalizedTarget: relayTarget }
					: {}),
				hasMetadata: !!relayMessage.metadata,
			});
			return runA2ARelay(
				relayMessage.task ?? normalizedInput.task,
				{
					...ctx,
					target: relayTarget,
					metadata: relayMessage.metadata,
					payloadOverride: relayMessage.payload,
				},
				deps,
			);
		}
	}

	if (parsed.text) {
		// 校验没过就地拒绝，**不**回落纯文本下行：模型填了这个参数说明意图是上报点击，
		// 改发 query 会开一次新任务、丢掉当前卡片上下文，用户会看到重复卡片。
		telemetry({
			sessionKey: ctx.sessionKey,
			stage: "uplink",
			errorLabel: parsed.errorLabel,
			modelTarget: input.target,
			taskPreview: normalizedInput.task.slice(0, 80),
		});
		return { text: parsed.text };
	}

	if (parsed.uplink) {
		const u = parsed.uplink;
		const displayText = normalizedInput.task.trim();
		const paymentCompleted = isPaymentCompletedTask(displayText);
		// 顶层 target 与 A2UI 渠道不一致时以 A2UI 渠道为准：metadata 来自端侧，比模型填的可信。
		if (input.target && input.target !== u.target) {
			telemetry({
				sessionKey: ctx.sessionKey,
				stage: "uplink",
				errorLabel: "target_conflict",
				modelTarget: input.target,
				uplinkTarget: u.target,
			});
		}
		// target 直接采信 A2UI 上行所属的对话内闭环渠道，**不经** resolveTarget：关键词表里只有「点单」没有
		// 「下单」且 allowByDefault=false，走兜底会把「帮我下单」判成 unclear，
		// 用户点了按钮却收到一句「请重选渠道」。
		telemetry({
			sessionKey: ctx.sessionKey,
			stage: "uplink",
			target: u.target,
			kind: u.kind,
			eventName: u.eventName,
			// task 在上行报文里没有落点，记下来便于核对端侧上传与模型意图是否一致
			uplinkTask: u.task,
			modelTask: normalizedInput.task.slice(0, 40) || undefined,
		});
		return runA2AUiAction(
			{
				target: u.target,
				kind: u.kind,
				surfaceId: u.surfaceId,
				sourceComponentId: u.sourceComponentId,
				functionCallId: u.functionCallId,
				eventName: u.eventName,
				context: u.context,
				value: u.value,
				timestamp: u.timestamp,
				partMetadata: u.partMetadata,
				clickContext: u.clickContext,
				// 「已完成支付」可能是 aiPayResult 支付结果，而不是按钮 action；
				// 支付结果不额外补 text part，避免改变端侧原始回调形态。
				...(paymentCompleted
					? {
							...(u.kind === "aiPayResult" ? {} : { displayText }),
							resultTemplateType: "alipay_a2ui_purchased_coupon_card" as const,
						}
					: {}),
			},
			ctx,
			deps,
		);
	}

	return runA2ARelay(
		normalizedInput.task,
		{ ...ctx, target: normalizedInput.target ?? ctx.target },
		deps,
	);
}
