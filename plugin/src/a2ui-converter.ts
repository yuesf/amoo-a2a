import type { A2AFrame } from "./a2a-frames.js";
import type { Config } from "./config.js";

export interface A2uiConversionResponse {
	protocol: "a2ui_cloud_downlink";
	schemaVersion: number;
	messages: unknown[];
	renderStyles: unknown;
	clickContext: unknown;
	[key: string]: unknown;
}

export interface A2uiFetchResponse {
	ok: boolean;
	status: number;
	json(): Promise<unknown>;
}

export type A2uiFetch = (
	input: string | URL,
	init?: {
		method?: string;
		headers?: Record<string, string>;
		body?: string;
		signal?: AbortSignal;
	},
) => Promise<A2uiFetchResponse>;

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function isConversionResponse(
	value: unknown,
): value is A2uiConversionResponse {
	return (
		isRecord(value) &&
		value.protocol === "a2ui_cloud_downlink" &&
		value.schemaVersion === 1 &&
		Array.isArray(value.messages)
	);
}

/**
 * 将支付宝原始 artifact-update 帧批次转换为端侧 A2UI 下行核心包。
 *
 * 真实 botToken 只从运行时配置传入请求头，不进入 URL、请求体、日志或返回值。
 */
export async function convertA2uiFrames(
	frames: A2AFrame[],
	options: {
		config: Pick<
			Config,
			"a2uiConvertUrl" | "a2uiConvertBotToken" | "a2uiConvertTimeoutMs"
		>;
		fetchImpl?: A2uiFetch;
	},
): Promise<A2uiConversionResponse | undefined> {
	const token = options.config.a2uiConvertBotToken?.trim();
	if (!token || frames.length === 0) return undefined;

	const fetchImpl =
		options.fetchImpl ??
		(typeof globalThis.fetch === "function"
			? (globalThis.fetch.bind(globalThis) as A2uiFetch)
			: undefined);
	if (!fetchImpl) throw new Error("A2UI conversion fetch is unavailable");

	const timeoutMs = options.config.a2uiConvertTimeoutMs;
	const controller = new AbortController();
	const timer =
		Number.isFinite(timeoutMs) && timeoutMs > 0
			? setTimeout(() => controller.abort(), timeoutMs)
			: undefined;
	try {
		const response = await fetchImpl(options.config.a2uiConvertUrl, {
			method: "POST",
			headers: {
				Authorization: token,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ frames }),
			signal: controller.signal,
		});
		let body: unknown;
		try {
			body = await response.json();
		} catch {
			throw new Error(`A2UI conversion returned non-JSON HTTP ${response.status}`);
		}
		if (!response.ok) {
			const detail =
				isRecord(body) && typeof body.detail === "string"
					? body.detail
					: `HTTP ${response.status}`;
			throw new Error(`A2UI conversion failed: ${detail}`);
		}
		if (!isConversionResponse(body)) {
			throw new Error("A2UI conversion returned an invalid response");
		}
		return withOriginalTaskContext(body, frames);
	} finally {
		if (timer) clearTimeout(timer);
	}
}

function str(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function pickOriginalTaskContext(frames: A2AFrame[]): {
	taskId?: string;
	frameTaskId?: string;
	artifactId?: string;
} {
	for (const frame of frames) {
		const taskId = str(frame.result?.taskId);
		const frameTaskId = str(frame.taskId);
		const artifactId = str(frame.result?.artifact?.artifactId);
		if (taskId || frameTaskId || artifactId) {
			return { taskId, frameTaskId, artifactId };
		}
	}
	return {};
}

function withOriginalTaskContext(
	surface: A2uiConversionResponse,
	frames: A2AFrame[],
): A2uiConversionResponse {
	const context = pickOriginalTaskContext(frames);
	if (!context.taskId && !context.frameTaskId) return surface;
	const clickContext = isRecord(surface.clickContext) ? surface.clickContext : {};
	const uplink = isRecord(clickContext.uplink) ? clickContext.uplink : {};
	return {
		...surface,
		clickContext: {
			...clickContext,
			uplink: {
				...uplink,
				...(context.taskId && !str(uplink.taskId)
					? { taskId: context.taskId }
					: {}),
				...(context.frameTaskId && !str(uplink.frameTaskId)
					? { frameTaskId: context.frameTaskId }
					: {}),
				...(context.artifactId && !str(uplink.artifactId)
					? { artifactId: context.artifactId }
					: {}),
			},
		},
	};
}

/** 从转换结果的 messages 中取最近一张卡片的 surfaceId。 */
export function pickConvertedSurfaceId(
	surface: A2uiConversionResponse | undefined,
): string | undefined {
	for (const message of surface?.messages ?? []) {
		if (!isRecord(message)) continue;
		for (const key of [
			"createSurface",
			"updateComponents",
			"updateDataModel",
			"deleteSurface",
			"DeleteSurface",
		]) {
			const operation = message[key];
			if (!isRecord(operation)) continue;
			const surfaceId = operation.surfaceId;
			if (typeof surfaceId === "string" && surfaceId.trim()) {
				return surfaceId.trim();
			}
		}
	}
	return undefined;
}
