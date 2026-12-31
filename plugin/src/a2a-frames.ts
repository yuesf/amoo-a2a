// A2A 响应的「数据还原 + SSE 分帧 + 取终态帧」。纯函数，无副作用。

export interface A2APart {
	kind?: string;
	text?: string;
	data?: Record<string, unknown>;
	/** 端侧服务卡把 cardCode 等放在 part.metadata（与 data 平级） */
	metadata?: Record<string, unknown>;
}

export interface A2AArtifact {
	artifactId?: string;
	name?: string;
	parts?: A2APart[];
}

export interface A2AMessage {
	role?: string;
	parts?: A2APart[];
}

export interface A2AStatusObject {
	state?: string;
	/** 标准 A2A：TaskStatus 内嵌的状态消息（agent 回复常落于此） */
	message?: A2AMessage;
}

export interface A2AResult {
	taskId?: string;
	status?: A2AStatusObject | string;
	contextId?: string;
	/** 方言：顶层 message */
	message?: A2AMessage;
	/** result 本身即一个 Message 时，parts 直接挂在 result 上 */
	parts?: A2APart[];
	/** 方言：单数 artifact */
	artifact?: A2AArtifact;
	/** 标准 A2A：artifacts 复数数组 */
	artifacts?: A2AArtifact[];
	history?: unknown;
}

export interface A2AFrame {
	jsonrpc?: string;
	id?: string;
	taskId?: string;
	result?: A2AResult;
	error?: { code?: number; message?: string };
}

const TERMINAL_STATES = new Set(["completed", "failed", "rejected", "canceled"]);

/** 工具层 Response.data（解密后 A2A 明文）→ 文本 */
export function rawToText(data: unknown): string {
	if (data == null) return "";
	if (typeof data === "string") return data;
	if (data instanceof Uint8Array) return Buffer.from(data).toString("utf8");
	if (
		typeof data === "object" &&
		typeof (data as { b64?: unknown }).b64 === "string"
	) {
		return Buffer.from((data as { b64: string }).b64, "base64").toString(
			"utf8",
		);
	}
	try {
		return JSON.stringify(data);
	} catch {
		return "";
	}
}

/** SSE 多帧（逐行 `data: <json>`）或单条 JSON → 帧数组 */
export function collectFrames(text: string): A2AFrame[] {
	const trimmed = text.trim();
	if (!trimmed) return [];

	const frames: A2AFrame[] = [];
	let sawDataLine = false;
	for (const rawLine of trimmed.split(/\r?\n/u)) {
		const line = rawLine.trim();
		if (!line.startsWith("data:")) continue;
		sawDataLine = true;
		const payload = line.slice("data:".length).trim();
		if (!payload || payload === "[DONE]") continue;
		frames.push(...tryParseFrames(payload));
	}
	if (sawDataLine) return frames;

	// 非 SSE：单条 JSON 或 JSON 数组帧批次
	return tryParseFrames(trimmed);
}

function tryParseFrames(text: string): A2AFrame[] {
	try {
		const parsed = JSON.parse(text) as unknown;
		if (Array.isArray(parsed)) {
			return parsed.filter(
				(item): item is A2AFrame =>
					!!item && typeof item === "object" && !Array.isArray(item),
			);
		}
		return parsed && typeof parsed === "object" && !Array.isArray(parsed)
			? [parsed as A2AFrame]
			: [];
	} catch {
		return [];
	}
}

function stateOf(frame: A2AFrame): string {
	const status = frame.result?.status;
	if (typeof status === "string") return status;
	if (status && typeof status === "object") return status.state ?? "";
	return "";
}

/** 终态（completed/failed/rejected/canceled）优先，否则最后一帧 */
export function pickTerminalOrLastFrame(
	frames: A2AFrame[],
): A2AFrame | undefined {
	if (frames.length === 0) return undefined;
	for (const frame of frames) {
		if (frame.error) return frame;
		if (TERMINAL_STATES.has(stateOf(frame))) return frame;
	}
	return frames[frames.length - 1];
}

/**
 * 从一个 result 抽取 parts，兼容标准 A2A 与端侧方言。
 * 按优先级取「第一个非空来源」而非全合并——标准 completed 任务中
 * artifacts[].parts 与 status.message.parts 常为同一份内容，全合并会重复。
 * 优先级：标准 artifacts[] > 方言 artifact > 标准 status.message > 方言 message > result.parts
 */
export function partsOf(result: A2AResult | undefined): A2APart[] {
	if (!result) return [];

	const fromArtifacts: A2APart[] = [];
	if (Array.isArray(result.artifacts)) {
		for (const a of result.artifacts) {
			if (a?.parts) fromArtifacts.push(...a.parts);
		}
	}
	if (fromArtifacts.length) return fromArtifacts;

	if (result.artifact?.parts?.length) return result.artifact.parts;

	if (
		typeof result.status === "object" &&
		result.status?.message?.parts?.length
	) {
		return result.status.message.parts;
	}

	if (result.message?.parts?.length) return result.message.parts;

	if (Array.isArray(result.parts) && result.parts.length) return result.parts;

	return [];
}
