import { createHash, randomUUID } from "node:crypto";
import {
	invokeDirectAbility,
	type AbilityCliExecutor,
	type DirectAbilitySendCtx,
	type RawResponse,
	TRANSPORT_ERR,
} from "./transport.js";
import type { NodesInvokeRuntime } from "./nodes-invoke.js";
import {
	buildWechatUninstalledCard,
	buildWechatVersionTooLowCard,
	type WechatCardEnvelope,
	type WechatTaskIdContext,
} from "./wechat-card.js";

/** The device-side atomic ability defined by the WeChat A2A contract. */
export const WECHAT_ABILITY_METHOD =
	"proxy_third_party_ability_wechat_voice_control";
/** Fixed atomic-ability target understood by the device-side provider. */
export const DEFAULT_WECHAT_TARGET = "wechat";
/** Fixed launch operation for the first version of the WeChat ability. */
export const DEFAULT_WECHAT_OPERATION = "start";
/** Fallback context id used when the host does not expose session metadata. */
export const DEFAULT_WECHAT_CONTEXT_ID = "ctx-001";
/** The first input of every new WeChat A2A session starts at turn 0. */
export const DEFAULT_WECHAT_TURN_ID = 0;
/** Backward-compatible alias for callers that describe the initial turn. */
export const WECHAT_INITIAL_TURN_ID = DEFAULT_WECHAT_TURN_ID;
/** Launch-phase budget; it does not cover the user's later WeChat interaction. */
export const DEFAULT_WECHAT_TIMEOUT_MS = 30_000;
export const DEFAULT_WECHAT_SUCCESS_MESSAGE =
	"微信已打开，请在微信里继续完成操作";
export const DEFAULT_WECHAT_FAILURE_MESSAGE = "暂时打不开微信，请稍后再试";

export interface WechatAbilityConfig {
	abilityMethod: string;
	timeoutMs: number;
	gatewayTimeoutMs: number;
}

/**
 * Atomic abilities may use either a numeric business code or a symbolic
 * error enum.  Keep the symbolic form when it is not one of the codes
 * explicitly defined by the WeChat/CommonAbility protocol.
 */
export type WechatErrorCode = number | string;

export interface WechatInvokeContext {
	toolCallId?: string;
	sessionId?: string;
	sessionKey?: string;
	extra?: Partial<WechatExtra>;
	nodeId?: string;
	nodeName?: string;
	deviceId?: string;
	traceId?: string;
	stepclaw?: Record<string, unknown>;
	nodes?: NodesInvokeRuntime;
	transportMode?: DirectAbilitySendCtx["transportMode"];
	cliExecutor?: AbilityCliExecutor;
	logTelemetry?: (event: Record<string, unknown>) => void;
}

export interface WechatAbilityResult {
	/** WeChat business code, or an unknown atomic-ability code preserved verbatim. */
	code: WechatErrorCode;
	/** Device-provided user-facing text, or a safe cloud fallback. */
	message: string;
}

export interface WechatAbilityParams {
	target: string;
	payload: string;
	timeout: number;
}

/** 云端透传给微信原子能力的会话/链路关联字段。 */
export interface WechatExtra {
	conversationId: string;
	sessionid: string;
	traceId: string;
	sessionKey: string;
}

export interface WechatStartPayloadMeta {
	contextId: string;
	turnId: number;
}

export interface WechatStartPayload {
	operation: typeof DEFAULT_WECHAT_OPERATION;
	contextId: string;
	turnId: number;
	inputVoiceText: string;
	/**
	 * Optional for backwards-compatible direct builder callers; run path always
	 * supplies it. The atomic ability contract carries this field as a JSON
	 * string rather than a nested object.
	 */
	extra?: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
	return value && typeof value === "object" && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;
}

function positiveInt(value: unknown, fallback: number): number {
	const n =
		typeof value === "number"
			? value
			: typeof value === "string" && value.trim()
				? Number(value)
				: Number.NaN;
	return Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function nonEmptyString(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function firstNonEmpty(...values: Array<string | undefined>): string {
	for (const value of values) {
		if (value?.trim()) return value.trim();
	}
	return "";
}

function compactContextPart(value: string, maxLength = 48): string {
	const source = value.trim();
	if (!source) return "";
	const normalized = source
		.replace(/[^A-Za-z0-9._-]+/gu, "_")
		.replace(/^_+|_+$/gu, "");
	if (normalized === source && normalized.length <= maxLength) {
		return normalized;
	}
	const digest = createHash("sha256").update(source).digest("hex").slice(0, 12);
	if (!normalized) return digest;
	const prefixLength = Math.max(1, maxLength - digest.length - 1);
	return `${normalized.slice(0, prefixLength)}-${digest}`;
}

/**
 * Resolve the WeChat context id from host session metadata.
 *
 * This follows the Alipay convention for the session scope: prefer the
 * framework `sessionId`, then `sessionKey` (including injected `_stepclaw_`
 * metadata). A tool call can still be retried or repeated within one chat, so
 * append its `toolCallId` to keep `(contextId, turnId=0)` distinct.
 */
export function resolveWechatContextId(
	ctx: Pick<
		WechatInvokeContext,
		"sessionId" | "sessionKey" | "toolCallId" | "stepclaw"
	>,
): string {
	const stepclaw = asRecord(ctx.stepclaw);
	const sessionScope = firstNonEmpty(
		ctx.sessionId,
		nonEmptyString(stepclaw?.sessionId),
		ctx.sessionKey,
		nonEmptyString(stepclaw?.sessionKey),
	);
	const invocationScope = firstNonEmpty(
		ctx.toolCallId,
		nonEmptyString(stepclaw?.toolCallId),
	);
	const base = compactContextPart(sessionScope || DEFAULT_WECHAT_CONTEXT_ID);
	const suffix = compactContextPart(invocationScope);
	return suffix ? `wx_${base}_${suffix}` : `wx_${base}`;
}

/**
 * Build the device-side atomic ability parameters.
 *
 * The outer ability contract is intentionally different from the Alipay
 * relay: `target` is a string, `payload` is a JSON string (not base64), and
 * `timeout` is an integer in milliseconds. The payload shape is fixed by the
 * atomic ability and must remain flat apart from the linkage object:
 * `{operation,contextId,turnId,inputVoiceText,extra}`.
 * The PerfBinder Bundle `payload` is a separate protocol layer and must not be
 * substituted here.
 */
export function buildWechatAbilityParams(
	inputVoiceText: string,
	timeoutMs: number,
	meta: WechatStartPayloadMeta = {
		contextId: DEFAULT_WECHAT_CONTEXT_ID,
		turnId: DEFAULT_WECHAT_TURN_ID,
	},
	extra?: Partial<WechatExtra>,
): WechatAbilityParams & Record<string, unknown> {
	const normalizedTimeoutMs = Math.max(1, Math.trunc(timeoutMs));
	const normalizedInput = inputVoiceText.trim();
	const contextId = meta.contextId.trim();
	const turnId = meta.turnId;
	if (!normalizedInput) throw new Error("inputVoiceText must not be empty");
	if (!contextId) throw new Error("contextId must not be empty");
	if (!Number.isInteger(turnId) || turnId < 0) {
		throw new Error("turnId must be a non-negative integer");
	}
	const payload: WechatStartPayload = {
		operation: DEFAULT_WECHAT_OPERATION,
		contextId,
		turnId,
		inputVoiceText: normalizedInput,
		...(extra
			? {
					extra: JSON.stringify({
						conversationId: extra.conversationId?.trim() ?? "",
						sessionid: extra.sessionid?.trim() ?? "",
						traceId: extra.traceId?.trim() ?? "",
						sessionKey: extra.sessionKey?.trim() ?? "",
					}),
				}
			: {}),
	};
	return {
		target: DEFAULT_WECHAT_TARGET,
		payload: JSON.stringify(payload),
		timeout: normalizedTimeoutMs,
	};
}

/** Read only the cloud-owned launch settings; AgentCard fields stay on device. */
export function resolveWechatConfig(value?: unknown): WechatAbilityConfig {
	const root = asRecord(value);
	const nested = asRecord(root?.wechat);
	const timeoutMs = positiveInt(
		nested?.timeoutMs ?? root?.wechatTimeoutMs,
		DEFAULT_WECHAT_TIMEOUT_MS,
	);
	return {
		abilityMethod:
			typeof nested?.abilityMethod === "string" && nested.abilityMethod.trim()
				? nested.abilityMethod.trim()
				: WECHAT_ABILITY_METHOD,
		timeoutMs,
		gatewayTimeoutMs: positiveInt(
			nested?.gatewayTimeoutMs ?? root?.wechatGatewayTimeoutMs,
			timeoutMs + 30_000,
		),
	};
}

function responseMessage(raw: RawResponse): string {
	// A device-provided success message can be ambiguous (for example "已接受")
	// and may cause the host model to claim that the message/call completed.
	// Normalize every code=0 launch result to the explicit cloud-owned wording.
	if (raw.code === 0) return DEFAULT_WECHAT_SUCCESS_MESSAGE;

	const message = raw.message?.trim();
	// For non-zero results, preserve the atomic ability's original error text.
	// Only use the cloud fallback when the device/transport returned no message.
	return message || DEFAULT_WECHAT_FAILURE_MESSAGE;
}

function usableWechatErrorCode(value: unknown): WechatErrorCode | undefined {
	if (typeof value === "number") {
		return Number.isFinite(value) && value !== 0 ? Math.trunc(value) : undefined;
	}
	if (typeof value !== "string" || !value.trim()) return undefined;
	if (/^-?\d+(?:\.\d+)?$/u.test(value.trim()) && Number(value) === 0) {
		return undefined;
	}
	return value.trim();
}

function appRequirementFromMessage(value: unknown): WechatAppRequirement | undefined {
	if (typeof value !== "string") return undefined;
	const normalized = value.trim().toLowerCase();
	if (
		normalized.includes("wechat is not installed") ||
		normalized.includes("微信未安装") ||
		normalized.includes("未安装微信")
	) {
		return "not-installed";
	}
	if (
		normalized.includes("wechat version is too low") ||
		normalized.includes("微信版本过低") ||
		normalized.includes("版本过低")
	) {
		return "version-too-low";
	}
	return undefined;
}

function atomicWechatCode(value: unknown): WechatErrorCode | undefined {
	if (typeof value === "number") {
		return Number.isFinite(value) ? Math.trunc(value) : undefined;
	}
	if (typeof value !== "string" || !value.trim()) return undefined;
	const normalized = value.trim();
	return /^-?\d+(?:\.\d+)?$/u.test(normalized) &&
		Number.isFinite(Number(normalized))
		? Math.trunc(Number(normalized))
		: normalized;
}

/**
 * Find an explicit upstream errorCode nested in a direct-ability response.
 * Do not treat arbitrary business `data.code` fields as transport errors.
 */
function findNestedWechatErrorCode(
	value: unknown,
	depth = 0,
	allowCodeField = false,
): WechatErrorCode | undefined {
	if (depth > 6 || value == null || typeof value !== "object") {
		return undefined;
	}
	if (Array.isArray(value)) {
		for (const item of value) {
			const found = findNestedWechatErrorCode(
				item,
				depth + 1,
				allowCodeField,
			);
			if (found !== undefined) return found;
		}
		return undefined;
	}
	const record = value as Record<string, unknown>;
	for (const key of ["errorCode", "error_code", "rawErrorCode"]) {
		const found = usableWechatErrorCode(record[key]);
		if (found !== undefined) return found;
	}
	if (allowCodeField) {
		const found = usableWechatErrorCode(record.code);
		if (found !== undefined) return found;
	}
	for (const key of ["error", "cause"]) {
		if (key in record) {
			const found = findNestedWechatErrorCode(record[key], depth + 1, true);
			if (found !== undefined) return found;
		}
	}
	for (const key of ["details", "payload", "content"]) {
		if (key in record) {
			const found = findNestedWechatErrorCode(record[key], depth + 1, false);
			if (found !== undefined) return found;
		}
	}
	return undefined;
}

function preserveRawWechatCode(
	raw: RawResponse,
	nestedData?: unknown,
): WechatErrorCode {
	/*
	 * The atomic ability's own outer `code` is authoritative. Only when that
	 * field was absent may an auxiliary/original `errorCode` replace the
	 * transport sentinel. Locally generated failures without either value use
	 * the normalized transport code.
	 */
	const atomicCode = atomicWechatCode(raw.atomicCode);
	if (atomicCode !== undefined) return atomicCode;
	if (raw.code === 0) return 0;
	const original =
		usableWechatErrorCode(raw.errorCode) ??
		findNestedWechatErrorCode(nestedData);
	if (original !== undefined) {
		return original;
	}
	return Number.isFinite(raw.code) ? Math.trunc(raw.code) : TRANSPORT_ERR;
}

export type WechatAppRequirement = "not-installed" | "version-too-low";

function wechatBusinessCodeFromSdkError(value: unknown): number | undefined {
	if (typeof value !== "string") return undefined;
	switch (value.trim().toLowerCase()) {
		case "wxnotinstalled":
			return 17001;
		case "wxversiontoolow":
			return 17002;
		case "sdkversiontoolow":
			return 17003;
		case "accountnotready":
			return 17004;
		case "block":
			return 17005;
		case "alreadystart":
			return 17006;
		case "connectfail":
			return 18001;
		case "sdksignfail":
			return 18002;
		case "sdkverifyfail":
			return 18003;
		case "wxverifyappsignfail":
			return 18004;
		case "unknown":
		case "unknow":
		case "success":
			// Success is valid only on the normal onStart(session) path. If it
			// appears in an error/code field, §10.2 treats it as protocol error.
			return 18005;
		default:
			return undefined;
	}
}

/**
 * Some host/node versions wrap a known SDK failure as
 * `ABILITY_CALL_FAILED` and leave the semantic error only in `message`.
 * Map only exact, protocol-defined SDK failure messages; arbitrary messages
 * remain untouched.
 */
function wechatBusinessCodeFromWrappedMessage(
	value: unknown,
): number | undefined {
	if (typeof value !== "string") return undefined;
	const normalized = value.trim().toLowerCase();
	switch (normalized) {
		case "sdk sign failed":
		case "sdk signature failed":
		case "sdk 签名失败":
			return 18002;
		case "sdk verify failed":
		case "sdk verification failed":
		case "sdk 验签失败":
			return 18003;
		case "wechat verify app sign failed":
		case "wechat app signature verification failed":
		case "微信校验应用签名失败":
		case "应用签名校验失败":
			return 18004;
		default:
			return undefined;
	}
}

function findWechatSdkBusinessCode(
	value: unknown,
	depth = 0,
): number | undefined {
	if (depth > 5 || value == null) return undefined;
	if (
		typeof value === "number" &&
		Number.isFinite(value) &&
		value >= 10_000 &&
		value < 19_000
	) {
		return Math.trunc(value);
	}
	const direct = wechatBusinessCodeFromSdkError(value);
	if (direct !== undefined) return direct;
	if (typeof value !== "object") return undefined;
	if (Array.isArray(value)) {
		for (const item of value) {
			const nested = findWechatSdkBusinessCode(item, depth + 1);
			if (nested !== undefined) return nested;
		}
		return undefined;
	}
	const record = value as Record<string, unknown>;
	for (const key of ["sdkError", "errorCode", "error_code", "code", "error"]) {
		if (key in record) {
			const nested = findWechatSdkBusinessCode(record[key], depth + 1);
			if (nested !== undefined) return nested;
		}
	}
	return undefined;
}

/** Resolve only the WeChat direct-ability app requirement states. */
export function getWechatAppRequirement(
	raw: RawResponse,
): WechatAppRequirement | undefined {
	const atomicCode = atomicWechatCode(raw.atomicCode);
	if (atomicCode !== undefined) {
		if (atomicCode === 17001) return "not-installed";
		if (atomicCode === 17002) return "version-too-low";
		const mappedAtomicCode = wechatBusinessCodeFromSdkError(atomicCode);
		if (mappedAtomicCode === 17001) return "not-installed";
		if (mappedAtomicCode === 17002) return "version-too-low";
		if (
			atomicCode === "ABILITY_CALL_FAILED" &&
			appRequirementFromMessage(raw.message)
		) {
			return appRequirementFromMessage(raw.message);
		}
		return undefined;
	}
	const messageRequirement = appRequirementFromMessage(raw.message);
	if (raw.code === TRANSPORT_ERR && messageRequirement) {
		return messageRequirement;
	}
	if (raw.code === 17001) return "not-installed";
	if (raw.code === 17002) return "version-too-low";
	if (raw.code >= 10_000 && raw.code < 19_000) return undefined;
	if (
		raw.code === TRANSPORT_ERR &&
		(raw.errorCode === 17001 ||
			raw.errorCode === "17001" ||
			raw.errorCode === "WxNotInstalled")
	) {
		return "not-installed";
	}
	if (
		raw.code === TRANSPORT_ERR &&
		(raw.errorCode === 17002 ||
			raw.errorCode === "17002" ||
			raw.errorCode === "WxVersionTooLow")
	) {
		return "version-too-low";
	}

	const sdkBusinessCode =
		wechatBusinessCodeFromSdkError(raw.atomicCode) ??
		(raw.code === TRANSPORT_ERR && raw.atomicCode === undefined
			? wechatBusinessCodeFromSdkError(raw.errorCode)
			: undefined) ??
		(raw.code === TRANSPORT_ERR &&
		raw.atomicCode === undefined &&
		raw.errorCode === undefined
			? findWechatSdkBusinessCode(raw.data)
			: undefined);
	if (sdkBusinessCode === 17001) return "not-installed";
	if (sdkBusinessCode === 17002) return "version-too-low";
	return undefined;
}

/** Compatibility helper for callers/tests that need the specific state. */
export function isWechatNotInstalledResponse(raw: RawResponse): boolean {
	return getWechatAppRequirement(raw) === "not-installed";
}

/** True when the direct WeChat response requires the app to be upgraded. */
export function isWechatVersionTooLowResponse(raw: RawResponse): boolean {
	return getWechatAppRequirement(raw) === "version-too-low";
}

export interface WechatToolResultContext extends WechatTaskIdContext {}

function appRequirementFromCode(
	code: WechatErrorCode,
): WechatAppRequirement | undefined {
	if (code === 17001 || code === "17001" || code === "WxNotInstalled") {
		return "not-installed";
	}
	if (
		code === 17002 ||
		code === "17002" ||
		code === "WxVersionTooLow"
	) {
		return "version-too-low";
	}
	return undefined;
}

function appRequirementFromResult(
	result: Pick<WechatAbilityResult, "code" | "message">,
): WechatAppRequirement | undefined {
	return (
		appRequirementFromCode(result.code) ??
		(result.code === "ABILITY_CALL_FAILED"
			? appRequirementFromMessage(result.message)
			: undefined)
	);
}

/**
 * Convert the internal ability result into the model-visible result.
 *
 * The normal path remains the historical `{code,message}` envelope. Only
 * WeChat-not-installed and WeChat-version-too-low are promoted to the
 * taskStatus=90 Card Center envelope required by
 * `docs/wechat/wechat-a2a-protocol.md`.
 */
export function toWechatToolResult(
	result: WechatAbilityResult,
	context: WechatToolResultContext = {},
): WechatCardEnvelope | Pick<WechatAbilityResult, "code" | "message"> {
	const appRequirement = appRequirementFromResult(result);
	if (appRequirement === "not-installed") {
		return buildWechatUninstalledCard(context);
	}
	if (appRequirement === "version-too-low") {
		return buildWechatVersionTooLowCard(context);
	}
	return { code: result.code, message: result.message };
}

/**
 * Invoke the WeChat launch ability. The cloud-facing tool accepts `task`, then
 * maps it to the device ability's `{target,payload,timeout}` contract.
 * A2A assembly, credentials, app checks and the later task lifecycle remain
 * device-side.
 */
export async function runWechatVoiceControl(
	task: string,
	ctx: WechatInvokeContext,
	config: WechatAbilityConfig = resolveWechatConfig(),
): Promise<WechatAbilityResult> {
	const normalizedTask = task.trim();
	if (!normalizedTask) {
		throw new Error("task must not be empty");
	}
	const timeoutMs = Math.max(1, Math.trunc(config.timeoutMs));
	const contextId = resolveWechatContextId(ctx);

	const raw = await invokeDirectAbility({
		abilityMethod: config.abilityMethod,
		abilityParams: buildWechatAbilityParams(normalizedTask, timeoutMs, {
			contextId,
			turnId: WECHAT_INITIAL_TURN_ID,
		}, ctx.extra),
		timeout: timeoutMs,
		gatewayTimeoutMs: config.gatewayTimeoutMs,
		toolCallId: ctx.toolCallId,
		sessionId: ctx.sessionId,
		sessionKey: ctx.sessionKey,
		nodeId: ctx.nodeId,
		nodeName: ctx.nodeName,
		deviceId: ctx.deviceId,
		traceId: ctx.traceId,
		stepclaw: ctx.stepclaw,
		nodes: ctx.nodes,
		transportMode: ctx.transportMode,
		cliExecutor: ctx.cliExecutor,
		nodeInvokeCommand: "ability.call",
		logTelemetry: ctx.logTelemetry,
	});

	const sdkBusinessCode =
		wechatBusinessCodeFromSdkError(atomicWechatCode(raw.atomicCode)) ??
		(atomicWechatCode(raw.atomicCode) === "ABILITY_CALL_FAILED"
			? wechatBusinessCodeFromWrappedMessage(raw.message)
			: undefined) ??
		(raw.code === TRANSPORT_ERR && raw.atomicCode === undefined
			? wechatBusinessCodeFromSdkError(raw.errorCode)
			: undefined) ??
		(raw.code === TRANSPORT_ERR &&
		raw.atomicCode === undefined &&
		raw.errorCode === undefined
			? findWechatSdkBusinessCode(raw.data)
			: undefined);
	const appRequirement = getWechatAppRequirement(raw);
	const atomicCode = atomicWechatCode(raw.atomicCode);
	const wrappedMessageCode =
		atomicCode === "ABILITY_CALL_FAILED"
			? wechatBusinessCodeFromWrappedMessage(raw.message)
			: undefined;
	const result: WechatAbilityResult = {
		code:
			wrappedMessageCode !== undefined
				? wrappedMessageCode
				: atomicCode === "ABILITY_CALL_FAILED"
					? atomicCode
					: appRequirement === "not-installed"
						? 17001
						: appRequirement === "version-too-low"
							? 17002
							: (sdkBusinessCode ?? preserveRawWechatCode(raw, raw.data)),
		message: responseMessage(raw),
	};
	ctx.logTelemetry?.({
		stage: "wechat-result-normalize",
		phase: "response",
		toolCallId: ctx.toolCallId,
		abilityMethod: config.abilityMethod,
		rawCode: raw.code,
		atomicCode: raw.atomicCode,
		errorCode: raw.errorCode,
		source: raw.source,
		rawMessage: raw.message,
		appRequirement,
		wrappedMessageCode,
		selectedCode: result.code,
		selectedMessage: result.message,
		dispatched: raw.dispatched,
		likelyCause: raw.likelyCause,
		debug: raw.debug
			? {
					ok: raw.debug.ok,
					exitCode: raw.debug.exitCode,
				}
			: undefined,
	});
	return result;
}
