// 端侧 A2UI 上行包的校验与归一。纯函数，无副作用。
//
// 为什么需要这一层：用户点「帮我下单」这类按钮时，卡片组件树里的
// `action.event.context` 是**数据模型路径引用**（真实样例 `{"context_data":{"path":"context_data"}}`），
// 真值在端侧 dataModel 里、且商品列表每项一份。云侧看组件树既解不了引用、
// 也分不出用户点的是列表第几项（两个按钮的组件 id 与 action 完全相同）。
// 所以事件必须由端侧上传**已解引用**的原件，本模块负责在发请求前把不合规的挡住。
//
// 包的形状（端侧随普通用户消息上云，经 BFF 透传并由运行时注入到工具调用参数）：
//   { provider,id,contextId,messageId,taskId,parts:[{kind,data:{version,action|functionResponse},metadata}],metadata? }
// 支付完成结果也兼容完整 JSON-RPC 形态：`params.message.parts[0].data.dataType="aiPayResult"`。
// 也允许工具外层透传 `{ tool, params, a2ui }`，但真正协议只读其中的 `a2ui`。
// `parts[0].data.action` 的键名与最终 A2A 报文里 `datas[0].action` 一致，端侧已完成
// 数据模型解引用，云侧只做包装、不重排字段——搬运链路越短越不容易错。

export type UplinkKind = "action" | "functionResponse" | "aiPayResult";

/** 归一后的上行事件，字段与 UiActionRequest 对齐，dispatch 直接透传。 */
export interface NormalizedUplink {
	target: string;
	/** 端侧建议的 task；上行报文里没有它的落点，仅进埋点便于排查 */
	task?: string;
	kind: UplinkKind;
	/** 端侧总会给；缺省时交给 runA2AUiAction 回落 session 里最近一张卡 */
	surfaceId?: string;
	sourceComponentId?: string;
	/** 用户点击的真实时刻（ms），端侧给；云侧不拿本地时钟顶替 */
	timestamp?: number;
	functionCallId?: string;
	eventName?: string;
	context?: Record<string, unknown>;
	value?: unknown;
	/** part.metadata 里的业务字段（itemId / upload…），端侧给，云侧原样搬 */
	partMetadata?: Record<string, unknown>;
	/** 下行包 a2uiSurface.clickContext 原样回传，含权威 transport.contextId */
	clickContext?: Record<string, unknown>;
}

/**
 * 从 clickContext 拆出的上行报文骨架。
 *
 * 这些值都是**云侧下行时预生成**、经 a2uiSurface.clickContext 下发给端侧的，端侧点击后
 * 原样回传。实测下行包与上行报文里的 id/messageId 逐字符相同，所以云侧不该重新生成——
 * 自己造一个新 messageId 会让支付宝对不上这次点击属于哪条下行消息。
 */
export interface UplinkSkeleton {
	/** → message.contextId */
	contextId?: string;
	/** → message.taskId；来自支付宝原始下行 result.taskId，经 clickContext.uplink 原样回传 */
	taskId?: string;
	/** 支付宝原始下行外层 taskId；仅透传保留，便于排查/后续协议收敛 */
	frameTaskId?: string;
	/** → 报文顶层 id */
	id?: string;
	/** → message.messageId */
	messageId?: string;
	/** → 报文 method */
	method?: string;
	/** → part.kind */
	partKind?: string;
	/** → part.metadata.mimeType */
	mimeType?: string;
	/** → data.version */
	dataVersion?: string;
	/** → params.metadata；端侧原始上行的消息级 metadata，云侧只补必需字段。 */
	metadata?: Record<string, unknown>;
}

export interface UplinkParseResult {
	/** 校验通过的归一结果；缺省表示没带上行包或校验失败 */
	uplink?: NormalizedUplink;
	/** 埋点用的稳定短码（英文，不外露给用户） */
	errorLabel?: string;
	/** 面向用户的诊断文案；有值即代表拒绝，调用方不得再发请求 */
	text?: string;
}

export interface NormalizedA2uiInput {
	a2ui: unknown;
	target?: string;
	task?: string;
	wrapped: boolean;
}

// ── 拒绝文案 ────────────────────────────────────────────────────────────
// 这些文案会透给用户，所以不写码值与内部协议细节。上行包由注入层写入、模型不经手，
// 走到这些分支基本意味着端侧与云侧版本不一致或端侧构造有误，靠 errorLabel 排查。

/** 结构不符（不是对象 / JSON 无效 / 缺 parts 事件本体）。 */
export const UPLINK_BAD_PROTOCOL_TEXT =
	"这个卡片操作的数据结构不对，请稍后重试或重新获取卡片。";
/** 缺 target：不知道发哪个渠道，且这类事件不允许走关键词兜底。 */
export const UPLINK_NO_TARGET_TEXT =
	"没能确定这次卡片操作要发往哪个渠道，请重新获取卡片再试。";
/** kind=action 缺事件名：支付宝无法判断用户做了什么操作。 */
export const UPLINK_NO_EVENT_NAME_TEXT =
	"没能识别这次卡片操作的类型，请重新获取卡片再试。";
/** context 里残留路径引用：端侧没做解引用，发出去支付宝拿不到业务 id。 */
export const UPLINK_UNRESOLVED_PATH_TEXT =
	"这次卡片操作里的数据还是模板占位、没有真实取值，请重新获取卡片再试。";

function isRecord(v: unknown): v is Record<string, unknown> {
	return !!v && typeof v === "object" && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
	return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/**
 * 是否残留未解引用的数据模型路径。
 *
 * 判据取「对象**只有** path 一个键且值为字符串」，而不是「含 path 键」——
 * 业务真值里恰好有个叫 path 的字段（如某个 URL 路径）不该被误伤，
 * 而组件树里的引用恰好就是 `{"path":"context_data"}` 这种单键形态。
 */
export function hasUnresolvedPath(v: unknown): boolean {
	if (Array.isArray(v)) return v.some(hasUnresolvedPath);
	if (!isRecord(v)) return false;
	const keys = Object.keys(v);
	if (keys.length === 1 && keys[0] === "path" && typeof v.path === "string") {
		return true;
	}
	return Object.values(v).some(hasUnresolvedPath);
}

/** 拆出上行报文骨架（云侧下行预生成 → 端侧原样回传的那批字段）。 */
export function pickUplinkSkeleton(clickContext: unknown): UplinkSkeleton {
	if (!isRecord(clickContext)) return {};
	const transport = isRecord(clickContext.transport)
		? clickContext.transport
		: undefined;
	const uplink = isRecord(clickContext.uplink)
		? clickContext.uplink
		: undefined;
	return {
		contextId: str(transport?.contextId),
		taskId: str(uplink?.taskId),
		frameTaskId: str(uplink?.frameTaskId),
		id: str(uplink?.id),
		messageId: str(uplink?.messageId),
		method: str(uplink?.method),
		partKind: str(uplink?.partKind),
		mimeType: str(uplink?.mimeType),
		dataVersion: str(uplink?.dataVersion),
		metadata: isRecord(clickContext.metadata)
			? clickContext.metadata
			: undefined,
	};
}

/** 从端侧回传的 clickContext 里取支付宝侧权威 contextId。 */
export function pickClickContextId(clickContext: unknown): string | undefined {
	return pickUplinkSkeleton(clickContext).contextId;
}

function reject(errorLabel: string, text: string): UplinkParseResult {
	return { errorLabel, text };
}

function stripJsonFence(text: string): string {
	const trimmed = text.trim();
	const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/iu);
	return fenced ? fenced[1].trim() : trimmed;
}

function firstJsonObject(text: string): string | undefined {
	const start = text.indexOf("{");
	if (start < 0) return undefined;
	let depth = 0;
	let inString = false;
	let escaped = false;
	for (let i = start; i < text.length; i++) {
		const ch = text[i];
		if (escaped) {
			escaped = false;
			continue;
		}
		if (ch === "\\") {
			escaped = inString;
			continue;
		}
		if (ch === '"') {
			inString = !inString;
			continue;
		}
		if (inString) continue;
		if (ch === "{") depth++;
		if (ch === "}") depth--;
		if (depth === 0) return text.slice(start, i + 1);
	}
	return undefined;
}

function parseMetadataA2ui(raw: unknown): unknown {
	let value = raw;
	for (let depth = 0; depth < 3; depth++) {
		if (typeof value !== "string") return value;
		const text = stripJsonFence(value);
		if (!text) return undefined;
		const embedded = firstJsonObject(text) ?? text;
		try {
			value = JSON.parse(embedded) as unknown;
		} catch {
			return value;
		}
	}
	return value;
}

export function normalizeA2uiInput(raw: unknown): NormalizedA2uiInput | undefined {
	const parsed = parseMetadataA2ui(raw);
	if (!isRecord(parsed)) return undefined;
	if (parsed.a2ui !== undefined && parsed.a2ui !== null) {
		const inner = parseMetadataA2ui(parsed.a2ui);
		if (inner === undefined || inner === null) return undefined;
		const params = isRecord(parsed.params) ? parsed.params : undefined;
		return {
			a2ui: inner,
			target: str(params?.target),
			task: str(params?.task),
			wrapped: true,
		};
	}
	return { a2ui: parsed, wrapped: false };
}

function firstRecord(values: unknown): Record<string, unknown> | undefined {
	if (!Array.isArray(values)) return undefined;
	return values.find(isRecord);
}

function messageOf(
	a2ui: Record<string, unknown>,
): Record<string, unknown> | undefined {
	const params = isRecord(a2ui.params) ? a2ui.params : undefined;
	return isRecord(params?.message) ? params.message : undefined;
}

function metadataOf(
	a2ui: Record<string, unknown>,
): Record<string, unknown> | undefined {
	const params = isRecord(a2ui.params) ? a2ui.params : undefined;
	if (isRecord(params?.metadata)) return params.metadata;
	return isRecord(a2ui.metadata) ? a2ui.metadata : undefined;
}

function normalizeFlatUplink(
	a2ui: Record<string, unknown>,
): Record<string, unknown> | undefined {
	const message = messageOf(a2ui);
	const parts = Array.isArray(message?.parts) ? message?.parts : a2ui.parts;
	const part = firstRecord(parts);
	const directData = a2ui.dataType === "aiPayResult" ? a2ui : undefined;
	const data = isRecord(part?.data) ? part.data : directData;
	const action = isRecord(data?.action) ? data.action : undefined;
	const functionResponse = isRecord(data?.functionResponse)
		? data.functionResponse
		: undefined;
	const aiPayResult = data?.dataType === "aiPayResult" ? data : undefined;
	const kind = action
		? "action"
		: functionResponse
			? "functionResponse"
			: aiPayResult
				? "aiPayResult"
				: undefined;
	if (!kind) return undefined;
	const partMetadata = isRecord(part?.metadata) ? part.metadata : undefined;
	const metadata = metadataOf(a2ui);
	const provider = str(a2ui.provider) ?? "mcp_ant";
	const uplink: Record<string, unknown> = {
		jsonrpc: "2.0",
		method: str(a2ui.method) ?? "message/send",
		id: str(a2ui.id),
		messageKind: "message",
		messageId: str(message?.messageId) ?? str(a2ui.messageId),
		taskId: str(message?.taskId) ?? str(a2ui.taskId),
		role: "user",
		partKind: str(part?.kind) ?? "data",
		mimeType: str(partMetadata?.mimeType),
		dataVersion: str(data?.version),
		itemId: str(partMetadata?.itemId),
		frameTaskId: str(a2ui.frameTaskId),
		artifactId: str(a2ui.artifactId),
	};
	for (const key of Object.keys(uplink)) {
		if (uplink[key] === undefined) delete uplink[key];
	}
	return {
		kind,
		...(action ? { action } : {}),
		...(functionResponse ? { functionResponse } : {}),
		...(aiPayResult ? { aiPayResult } : {}),
		...(partMetadata ? { partMetadata } : {}),
		clickContext: {
			provider,
			transport: { contextId: str(message?.contextId) ?? str(a2ui.contextId) },
			...(metadata ? { metadata } : {}),
			uplink,
		},
	};
}

export interface ReadUplinkOptions {
	/** A2UI 上行本身不含 target；由调用方按工具入参或配置确定对话内闭环渠道。 */
	target?: string;
	/** 用户上屏文案，仅用于埋点排查；不参与 A2A 事件体组装。 */
	task?: string;
}

/**
 * 校验并归一端侧上行包。
 *
 * 三种结果：① 无包 → 空结果，调用方走普通文本下行；② 校验失败 → 带 text 的拒绝，
 * 调用方**不得**回落下行（这个参数存在就意味着用户点了卡片，回落会把点击当成新提问、
 * 开一次新任务并丢掉当前卡片上下文，用户会看到重复卡片）；③ 通过 → uplink 有值。
 *
 * 分流依据是「运行时注入的 A2UI 上行存在」而非协议魔数：包由端侧随 chat.send 透传，
 * 上游搬运到工具调用参数，模型全程不经手，没有自造结构的风险。
 */
export function readUplink(
	raw: unknown,
	options: ReadUplinkOptions = {},
): UplinkParseResult {
	if (raw === undefined || raw === null) return {};
	if (typeof raw === "string" && !raw.trim()) return {};
	const normalizedInput = normalizeA2uiInput(raw);
	if (!normalizedInput || !isRecord(normalizedInput.a2ui)) {
		return reject("uplink_not_object", UPLINK_BAD_PROTOCOL_TEXT);
	}
	const a2ui = normalizeFlatUplink(normalizedInput.a2ui);
	if (!a2ui) return reject("uplink_no_action", UPLINK_BAD_PROTOCOL_TEXT);

	// target 不在 A2UI 上行内，调用方按工具入参或唯一 a2uiCard 渠道确定；仍不走关键词兜底。
	const target = str(options.target);
	if (!target) return reject("uplink_no_target", UPLINK_NO_TARGET_TEXT);

	const kind = a2ui.kind as UplinkKind;
	const payload = isRecord(a2ui.action)
		? a2ui.action
		: isRecord(a2ui.functionResponse)
			? a2ui.functionResponse
			: isRecord(a2ui.aiPayResult)
				? a2ui.aiPayResult
				: undefined;
	if (!payload) return reject("uplink_no_action", UPLINK_BAD_PROTOCOL_TEXT);

	const eventName = str(payload.name);
	const context = isRecord(payload.context) ? payload.context : undefined;

	if (kind === "action" && !eventName) {
		return reject("uplink_no_event_name", UPLINK_NO_EVENT_NAME_TEXT);
	}
	if (hasUnresolvedPath(context)) {
		return reject("unresolved_path", UPLINK_UNRESOLVED_PATH_TEXT);
	}

	return {
		uplink: {
			target,
			task: str(options.task),
			kind,
			surfaceId: str(payload.surfaceId),
			sourceComponentId: str(payload.sourceComponentId),
			timestamp:
				typeof payload.timestamp === "number" &&
				Number.isFinite(payload.timestamp)
					? payload.timestamp
					: undefined,
			functionCallId: str(payload.functionCallId),
			eventName,
			context,
			value: kind === "aiPayResult" ? payload : payload.value,
			partMetadata: isRecord(a2ui.partMetadata) ? a2ui.partMetadata : undefined,
			clickContext: isRecord(a2ui.clickContext) ? a2ui.clickContext : undefined,
		},
	};
}
