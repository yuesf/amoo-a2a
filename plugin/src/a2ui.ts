// A2UI v0.9 协议的解析（下行）与上行报文组装。纯函数，无副作用。
//
// 协议来源：tmp/智跃星辰对话内闭环(MCP)接入文档 §3.3/§3.4/§6，tmp/智跃星辰 MCP 卡片协议。
// 两份文档对同一条链路给了**两套形状**，本模块同时兼容（差异见各函数注释），
// 联调时若支付宝侧收敛到其中一种，删掉另一支即可。

import type { A2AFrame, A2APart } from "./a2a-frames.js";
import { partsOf } from "./a2a-frames.js";

/** A2UI 数据流本体：随 `_meta.a2ui` 原样交给宿主渲染器，不做二次加工。 */
export interface A2uiPayload {
	/** a2ui 协议版本，宿主据此处理兼容性 */
	version: string;
	/** createSurface / updateComponents / updateDataModel / DeleteSurface / X2DeleteComponent 序列 */
	datas: unknown[];
}

/** A2UI 缺省协议版本：两份文档的全部样例都是 v0.9。 */
const DEFAULT_A2UI_VERSION = "v0.9";

/** A2UI datas 元素的合法指令键（§6.4.1 标准部分 + §6.4.2 扩展）。 */
const A2UI_DIRECTIVE_KEYS = [
	"createSurface",
	"updateComponents",
	"updateDataModel",
	"DeleteSurface",
	"deleteSurface",
	"X2DeleteComponent",
	"X2CallFunction",
];

function isRecord(v: unknown): v is Record<string, unknown> {
	return !!v && typeof v === "object" && !Array.isArray(v);
}

/** datas 元素是否是一条 A2UI 指令。 */
function isA2uiDirective(entry: unknown): boolean {
	if (!isRecord(entry)) return false;
	return A2UI_DIRECTIVE_KEYS.some((k) => k in entry);
}

/**
 * 从一个 part 抽 A2UI 数据。
 *
 * **判据只看结构，不看 part.kind** —— 两份文档的 kind 就不一致：
 *   ① 卡片协议文档：`{"kind":"A2UICard","data":{"version","datas"}}`
 *   ② 接入文档 §3.3：`{"kind":"data","data":{"dataType":"a2ui","version","datas"}}`
 * 且接入文档 §3.5 自己就标了「a2ui（命名待确认）」。kind/dataType 白名单越窄，
 * 端侧一改名就把成功的响应解析成空卡（alipay_xui 在 dataType 白名单上踩过同样的坑：
 * 2026-08-19 芭芭农场领肥料把 seamlessViewport 解析丢了）。所以只认「data.datas 是数组
 * 且至少一条是 A2UI 指令」这个结构特征。
 */
function a2uiOf(part: A2APart): A2uiPayload | undefined {
	const d = part.data;
	if (!isRecord(d)) return undefined;
	const datas = d.datas;
	if (!Array.isArray(datas) || !datas.some(isA2uiDirective)) return undefined;
	const version =
		typeof d.version === "string" && d.version.trim() ? d.version.trim() : "";
	return { version, datas };
}

/** 仅保留包含可识别 A2UI data part 的帧，供转换接口使用。 */
export function filterA2uiFrames(frames: A2AFrame[]): A2AFrame[] {
	return frames.filter((frame) =>
		partsOf(frame.result).some((part) => Boolean(a2uiOf(part))),
	);
}

/**
 * 遍历**所有**帧收 A2UI 数据；无则 undefined。
 *
 * 流式分片（§3.3 append/lastChunk，同一 artifactId 的多片）按帧序把 datas 平铺合并，
 * 与 codec.collectCards「遍历所有帧」的口径一致——只看终态帧会丢掉先到的 createSurface。
 * version 取第一个给了值的分片，全都没给则回落 v0.9。
 */
export function collectA2ui(frames: A2AFrame[]): A2uiPayload | undefined {
	const datas: unknown[] = [];
	let version = "";
	for (const frame of frames) {
		for (const part of partsOf(frame.result)) {
			const payload = a2uiOf(part);
			if (!payload) continue;
			if (!version && payload.version) version = payload.version;
			datas.push(...payload.datas);
		}
	}
	if (datas.length === 0) return undefined;
	return { version: version || DEFAULT_A2UI_VERSION, datas };
}

/** 从 A2UI datas 里取 createSurface 的 surfaceId（上行 functionResponse/action 要用它定位卡片）。 */
export function pickSurfaceId(
	payload: A2uiPayload | undefined,
): string | undefined {
	for (const entry of payload?.datas ?? []) {
		if (!isRecord(entry)) continue;
		for (const key of [
			"createSurface",
			"updateComponents",
			"updateDataModel",
		]) {
			const inner = entry[key];
			if (!isRecord(inner)) continue;
			const sid = inner.surfaceId;
			if (typeof sid === "string" && sid.trim()) return sid.trim();
		}
	}
	return undefined;
}

// ── 上行（client => server）──────────────────────────────────────────────

export interface UiActionInput {
	surfaceId?: string;
	sourceComponentId?: string;
	functionCallId?: string;
	/** kind=action：A2UI action.event.name，如 submit_order / coupon_quantity_change / btn_click */
	eventName?: string;
	/** kind=action：随事件带的数据模型路径或取值 */
	context?: Record<string, unknown>;
	/** kind=functionResponse：端能力结果数据；kind=aiPayResult：支付结果 data 原文 */
	value?: unknown;
	/** action 的 timestamp（ms）：用户点击的真实时刻，端侧上传；缺省回落本地时钟 */
	now?: number;
	/** part.metadata 里的业务字段（itemId / upload 等），端侧原样上传 */
	partMetadata?: Record<string, unknown>;
	/** part.metadata.mimeType，取自下行 clickContext.uplink.mimeType */
	mimeType?: string;
	/** data.version，取自下行 clickContext.uplink.dataVersion */
	dataVersion?: string;
}

/** 上行 A2UI part 的 mimeType（clickContext.uplink.mimeType 缺省时的回落）。 */
const A2UI_UPLINK_MIME_TYPE = "application/a2ui+json";

/**
 * 端能力回调结果上行（接入文档 §3.4 + §6.4.2 X2FunctionResponse）：
 * `{"kind":"data","data":{"dataType":"functionResponse","response":{version,datas:[{functionResponse}]}}}`
 * 用于核身/支付等由 Action 或 CallFunction 产生的处理结果。
 *
 * part.metadata 按 action 分支类推（同为 A2UI 上行，mimeType 口径应一致），但这一支
 * **没有**独立的联调报文样例，联调时需与支付宝确认。
 */
export function functionResponsePart(input: UiActionInput): A2APart {
	return {
		kind: "data",
		data: {
			dataType: "functionResponse",
			response: {
				version: input.dataVersion ?? DEFAULT_A2UI_VERSION,
				datas: [
					{
						functionResponse: {
							surfaceId: input.surfaceId,
							...(input.sourceComponentId
								? { sourceComponentId: input.sourceComponentId }
								: {}),
							...(input.functionCallId
								? { functionCallId: input.functionCallId }
								: {}),
							value: input.value ?? "",
						},
					},
				],
			},
		},
		metadata: uplinkPartMetadata(input),
	};
}

/**
 * 支付完成结果上行：端侧支付收银台返回的是独立结果 part，而不是 A2UI action。
 * 真实报文形态为 `kind:"data"` + `data.dataType:"aiPayResult"`，结果字段直接平铺在 data。
 */
export function aiPayResultPart(input: UiActionInput): A2APart {
	const data = isRecord(input.value) ? input.value : {};
	return {
		kind: "data",
		data,
		...(input.partMetadata ? { metadata: input.partMetadata } : {}),
	};
}

/** 上行 part 的 metadata：mimeType（云侧下发）+ 端侧上传的业务字段（itemId / upload…）。 */
function uplinkPartMetadata(input: UiActionInput): Record<string, unknown> {
	return {
		mimeType: input.mimeType ?? A2UI_UPLINK_MIME_TYPE,
		...(input.partMetadata ?? {}),
	};
}

/**
 * 普通按钮事件上行（卡片协议文档「点击帮我下单 / 点击 +- / 点击立即支付」）。
 *
 * 形状以**联调确认的真实报文**为准：`kind:"data"`，`data` 用 `{version, datas:[{action}]}`
 * 包裹（与下行 A2UI 同构），业务字段挂 part.metadata：
 * `{"kind":"data","data":{"version":"v0.9","datas":[{"action":{...}}]},
 *   "metadata":{"mimeType":"application/a2ui+json","itemId":"...","upload":true}}`
 *
 * 早期卡片协议文档写的是 `kind:"A2UIAction"` + `data.action`（且 action 里还有个拼错的
 * `sourfaceId`），已确认不是最终形态，两者都已删除——留着只会让端侧读到错拼键。
 */
export function uiActionPart(input: UiActionInput): A2APart {
	const action = {
		surfaceId: input.surfaceId,
		sourceComponentId: input.sourceComponentId ?? "",
		timestamp: input.now ?? Date.now(),
		name: input.eventName ?? "",
		context: input.context ?? {},
	};
	return {
		kind: "data",
		data: {
			version: input.dataVersion ?? DEFAULT_A2UI_VERSION,
			datas: [{ action }],
		},
		metadata: uplinkPartMetadata(input),
	};
}
