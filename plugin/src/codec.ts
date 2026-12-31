// codec：A2A 报文组装(buildPayload) + 解析(parse) + 转述(narrate)。纯函数，无副作用、无凭证。

import {
	type A2AFrame,
	type A2APart,
	collectFrames,
	partsOf,
	pickTerminalOrLastFrame,
	rawToText,
} from "./a2a-frames.js";
import { type A2uiPayload, collectA2ui } from "./a2ui.js";
import type { TargetConfig } from "./config.js";

export type A2AStatus =
	| "submitted"
	| "working"
	| "input-required"
	| "completed"
	| "rejected"
	| "canceled"
	| "failed"
	| "unknown";

export interface NeutralTurn {
	userText: string;
	agentText: string;
	messageId?: string;
}

export interface CardData {
	kind: "quickCard" | "raw" | "service" | "viewport";
	data: {
		dataType?: string;
		deeplink?: string;
		pkgName?: string;
		cardData?: string; // AES-GCM 加密串，云端不解密，原样透传端侧
		// 服务直达卡（part.kind==="data"，无 dataType/type）：跳转链接 dp + 图标 icon + 名称 name
		dp?: string;
		icon?: string;
		name?: string;
		description?: string;
		// viewport 卡（支付宝阿宝自动执行类，如 seamlessViewport）：包名字段是 packageName，不是 pkgName
		packageName?: string;
	};
}

export interface ParsedResult {
	status: A2AStatus;
	text: string;
	contextId?: string;
	turns?: NeutralTurn[];
	cards: CardData[];
	/** A2UI v0.9 卡片数据流（对话内闭环 MCP 渠道）；非 A2UI 响应缺省 */
	a2ui?: A2uiPayload;
	/** A2A JSON-RPC error 码（如未登录 105）；仅 failed 帧带 error 时有值 */
	errorCode?: number;
	/** A2A JSON-RPC error 文案（如 noLogin）；不直接外露给用户 */
	errorMessage?: string;
	raw: unknown;
}

export interface BuildInput {
	task: string;
	contextId?: string;
	turns?: NeutralTurn[];
	userLoc?: { latitude: string; longitude: string };
	/** 端侧 A2A/A2UI 原始消息携带的业务元数据，云侧补齐必需字段后透传。 */
	metadata?: Record<string, unknown>;
	messageId: string;
	callerTaskId?: string;
}

const VALID_STATUS = new Set<A2AStatus>([
	"submitted",
	"working",
	"input-required",
	"completed",
	"rejected",
	"canceled",
	"failed",
	"unknown",
]);

function uuid(): string {
	// 不依赖外部 uuid 包；用 crypto.randomUUID（Node 18+）
	return globalThis.crypto?.randomUUID
		? globalThis.crypto.randomUUID()
		: `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}

/** 中性轮次 → A2A history `[{role,parts,messageId,contextId,agentId?}]` */
export function toA2AHistory(
	turns: NeutralTurn[],
	contextId?: string,
	agentId?: string,
): Array<Record<string, unknown>> {
	const out: Array<Record<string, unknown>> = [];
	for (const t of turns) {
		const base = {
			...(contextId ? { contextId } : {}),
			...(agentId ? { agentId } : {}),
		};
		out.push({
			role: "user",
			parts: [{ kind: "text", text: t.userText }],
			messageId: t.messageId ?? `h-${uuid()}`,
			...base,
		});
		out.push({
			role: "agent",
			parts: [{ kind: "text", text: t.agentText }],
			messageId: `${t.messageId ?? `h-${uuid()}`}-r`,
			...base,
		});
	}
	return out;
}

/** A2A history → 中性轮次（成对折叠 user/agent） */
export function fromA2AHistory(history: unknown): NeutralTurn[] | undefined {
	if (!Array.isArray(history)) return undefined;
	const turns: NeutralTurn[] = [];
	let pendingUser: string | undefined;
	let pendingId: string | undefined;
	for (const item of history) {
		if (!item || typeof item !== "object") continue;
		const rec = item as {
			role?: string;
			parts?: A2APart[];
			messageId?: string;
		};
		const text = (rec.parts ?? [])
			.filter((p) => p.kind === "text")
			.map((p) => p.text ?? "")
			.join("");
		if (rec.role === "user") {
			pendingUser = text;
			pendingId = rec.messageId;
		} else if (rec.role === "agent") {
			turns.push({
				userText: pendingUser ?? "",
				agentText: text,
				messageId: pendingId,
			});
			pendingUser = undefined;
			pendingId = undefined;
		}
	}
	return turns.length ? turns : undefined;
}

/** 在对象上按点分路径写值（用于落 Token 占位符） */
export function setByPath(
	obj: Record<string, unknown>,
	path: string,
	value: unknown,
): void {
	const keys = path.split(".").filter(Boolean);
	if (keys.length === 0) return;
	let cur: Record<string, unknown> = obj;
	for (let i = 0; i < keys.length - 1; i++) {
		const key = keys[i];
		if (typeof cur[key] !== "object" || cur[key] === null) cur[key] = {};
		cur = cur[key] as Record<string, unknown>;
	}
	cur[keys[keys.length - 1]] = value;
}

/** 请求侧必带 meta 守门：仅校验无条件必传项 agentId/url 非空。
 *  lbs（position）为条件必传（依赖位置时才带），不在此判定。返回缺失字段名数组。 */
export function missingRequiredMeta(cfg: TargetConfig): string[] {
	const fields = cfg.metaDataFields ?? [];
	const missing: string[] = [];
	if (fields.includes("agentId") && !cfg.agentId?.trim()) missing.push("agentId");
	if (fields.includes("url") && !cfg.url?.trim()) missing.push("url");
	return missing;
}

/** 组装端侧 A2A 请求报文（含 Token 占位符；真实 Token 由工具层填装） */
export function buildPayload(cfg: TargetConfig, a: BuildInput): Buffer {
	const method =
		cfg.method ?? (cfg.streaming === false ? "message/send" : "message/stream");
	const message: Record<string, unknown> = {
		role: "user",
		parts: [{ kind: "text", text: a.task }],
		messageId: a.messageId,
		...(a.contextId ? { contextId: a.contextId } : {}),
	};
	const metadata: Record<string, unknown> = {
		...(a.metadata ?? {}),
		agentId: cfg.agentId,
		url: cfg.url,
		source: "xui_step",
		...(a.callerTaskId ? { callerTaskId: a.callerTaskId } : {}),
		...(a.userLoc ? { position: a.userLoc } : {}),
	};
	const history = a.turns?.length
		? { history: toA2AHistory(a.turns, a.contextId, cfg.agentId) }
		: {};

	const envelope = {
		jsonrpc: "2.0",
		id: `req-${uuid()}`,
		method,
	};
	const payload: Record<string, unknown> =
		cfg.wrapParams === false
			? { ...envelope, message, metadata, ...history }
			: { ...envelope, params: { message, metadata, ...history } };

	setByPath(payload, cfg.tokenPlaceholderPath, cfg.tokenPlaceholder);
	return Buffer.from(JSON.stringify(payload), "utf8");
}

function normalizeStatus(value: unknown): A2AStatus {
	const s = typeof value === "string" ? value : "";
	return VALID_STATUS.has(s as A2AStatus) ? (s as A2AStatus) : "unknown";
}

function* iterDataParts(frames: A2AFrame[]): Generator<Record<string, unknown>> {
	for (const frame of frames) {
		const parts = partsOf(frame.result);
		for (const part of parts) {
			if (part.kind === "data" && part.data && typeof part.data === "object") {
				yield part.data;
			}
		}
	}
}

function collectCards(frames: A2AFrame[]): CardData[] {
	const out: CardData[] = [];
	for (const d of iterDataParts(frames)) {
		const dd = d as {
			// 端侧方言：缴费卡用 dataType，景点等列表卡用 type
			dataType?: string;
			type?: string;
			deeplink?: string;
			pkgName?: string;
			cardData?: string;
			// 服务直达卡：无 dataType/type，跳转链接在 dp，图标/名称在 icon/name
			dp?: string;
			icon?: string;
			name?: string;
			description?: string;
			packageName?: string;
		};
		const kind = dd.dataType ?? dd.type;
		if (kind === "quickCard") {
			out.push({
				kind: "quickCard",
				data: {
					dataType: kind,
					deeplink: dd.deeplink,
					pkgName: dd.pkgName,
					cardData: dd.cardData,
				},
			});
			continue;
		}
		// 服务直达卡（如 HEATING_FEE_PAYMENT_CARD）：无 dataType/type，但 data 带 dp+name
		if (
			typeof dd.dp === "string" &&
			dd.dp.trim() &&
			typeof dd.name === "string" &&
			dd.name.trim()
		) {
			out.push({
				kind: "service",
				data: {
					dp: dd.dp,
					icon: dd.icon,
					name: dd.name,
					description: dd.description,
				},
			});
			continue;
		}
		// viewport 卡（支付宝阿宝自动执行类，如 dataType==="seamlessViewport"）：端侧只给一个 deeplink。
		// 按「带 deeplink 就收」而非枚举 dataType——端侧会继续新造 dataType，白名单越窄越容易
		// 把成功的结果解析成空卡（2026-08-19 芭芭农场领肥料即此坑）。下游 life_service 的
		// itemOfCard 对未知 kind 返回 undefined，故不会误触发缴费卡渲染。
		if (typeof dd.deeplink === "string" && dd.deeplink.trim()) {
			out.push({
				kind: "viewport",
				data: {
					...(kind ? { dataType: kind } : {}),
					deeplink: dd.deeplink.trim(),
					...(dd.packageName ? { packageName: dd.packageName } : {}),
					...(dd.pkgName ? { pkgName: dd.pkgName } : {}),
				},
			});
		}
	}
	return out;
}

/** 支付宝阿宝自动执行类任务（dataType==="showStepDescription" 等）把进度文案放在 data.text，
 *  一个 kind==="text" 的 part 都不给。仅在标准 text part 取空时作回落，否则 completed
 *  会转述出空串，模型只能凭空编造结果（2026-08-19 芭芭农场领肥料即此坑）。 */
function dataPartText(parts: A2APart[]): string {
	return parts
		.filter((p) => p.kind === "data")
		.map((p) => {
			const t = (p.data as { text?: unknown } | undefined)?.text;
			return typeof t === "string" ? t.trim() : "";
		})
		.filter(Boolean)
		.join("\n");
}

/** 解析工具层 Response.data（A2A 明文）为中性结果 */
export function parse(raw: { data?: unknown }): ParsedResult {
	const frames = collectFrames(rawToText(raw.data));
	const frame = pickTerminalOrLastFrame(frames);

	// JSON-RPC error / result 缺失 → 业务失败（含智能体业务码如 40002、未登录 105）
	if (!frame || frame.error || !frame.result) {
		return {
			status: "failed",
			text: "",
			cards: [],
			contextId: frame?.result?.contextId,
			errorCode:
				typeof frame?.error?.code === "number" ? frame.error.code : undefined,
			errorMessage:
				typeof frame?.error?.message === "string"
					? frame.error.message
					: undefined,
			raw: frame ?? null,
		};
	}
	const r = frame.result;

	// 状态：真实端侧为对象 status.state；工具层简化版为字符串
	const status = normalizeStatus(
		typeof r.status === "object" ? r.status?.state : r.status,
	);

	// 文本/卡片：兼容标准 A2A（artifacts[] / status.message）与端侧方言（artifact / message）
	const partsList = partsOf(r);
	const text =
		partsList
			.filter((p) => p.kind === "text")
			.map((p) => p.text ?? "")
			.join("") || dataPartText(partsList);

	return {
		status,
		contextId: r.contextId,
		text,
		turns: fromA2AHistory(r.history),
		cards: collectCards(frames),
		// A2UI 数据流：跨帧合并（流式分片），无则缺省。下游 pipeline 据此决定是否直返卡片。
		a2ui: collectA2ui(frames),
		raw: frame,
	};
}

/** 状态 → 给模型/用户的自然语言（剥离协议/渠道字样） */
export function narrate(p: ParsedResult): string {
	switch (p.status) {
		case "completed":
			return p.text;
		case "working":
		case "submitted":
			return p.text || "正在为您处理，请稍候…";
		case "input-required":
			return p.text;
		case "rejected":
			// 「失败、可重试」口径，与 route.EXEC_FAILED_TEXT 一致：不用「无法完成/不支持」，
			// 那种口吻会被模型翻成「暂不支持这个操作」并改走手机界面兜底。
			return "这次没能执行成功，可以再试一次。";
		case "canceled":
			return "请求已取消。";
		case "failed":
			return "服务暂时不可用，请稍后再试。";
		default:
			return p.text || "已处理完成。";
	}
}
