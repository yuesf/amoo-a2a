// 支付宝阿宝 MCP（对话内闭环）卡片信封：由 ask_third_party_agent（下行意图与
// _stepclaw_.a2ui 上行事件两条分支）的**返回值直接承载**，不走 exec 二跳下发。
//
// 宿主渲染契约（见 index.ts mcpCardResult 的注释）：
//   structuredContent + _meta 必须出现在返回值的**根节点**；
//   A2UI 转换后的下行核心包挂 structuredContent.businessData.a2uiSurface；
//   _meta.a2ui 保留原始协议本体，兼容旧宿主。

import type { A2uiPayload } from "./a2ui.js";
import type { A2uiConversionResponse } from "./a2ui-converter.js";

export interface AlipayMcpCardItem {
	primaryInfo: { title: string; subtitle: string };
	media: { icon: string };
	action: { label: string; appLink: string };
}

/** 1=任务未就绪（未安装等，卡片只出壳不给跳转）；2=任务就绪（卡片可用） */
export type AlipayMcpTaskStatus = 1 | 2;

export type AlipayMcpTemplateType =
	| "alipay_a2ui_coupon_list"
	| "alipay_a2ui_item_card"
	| "alipay_a2ui_purchased_coupon_card";

export interface AlipayMcpStructuredContent {
	taskId: string;
	sessionId: string;
	templateType: AlipayMcpTemplateType;
	taskTitle: string;
	bizChannel: "alipay_a2ui";
	taskStatus: AlipayMcpTaskStatus;
	summary: { title: string; desc: string; updatedAt: string };
	businessData: {
		items: AlipayMcpCardItem[];
		/** A2UI 转换接口返回的端侧可消费核心包。 */
		a2uiSurface?: A2uiConversionResponse;
	};
	error: null;
}

export interface AlipayMcpMeta {
	render: { templateId: "app_ui_card_center" };
	/** 兼容旧宿主的 A2UI v0.9 原始数据流（只有 version + datas）。 */
	a2ui?: A2uiPayload;
}

export interface AlipayMcpJsonRpcEnvelope {
	jsonrpc: "2.0";
	id: 1;
	result: {
		content: [{ type: "text"; text: string }];
		structuredContent: AlipayMcpStructuredContent;
		_meta: AlipayMcpMeta;
	};
}

const CARD_LABEL = "支付宝服务";

function shanghaiDate(now: number): Date {
	return new Date(now + 8 * 60 * 60 * 1000);
}

function shanghaiYmd(now: number): string {
	return shanghaiDate(now).toISOString().slice(0, 10).replace(/-/gu, "");
}

function shanghaiIso(now: number): string {
	return `${shanghaiDate(now).toISOString().slice(0, 19)}+08:00`;
}

function shortHex(): string {
	const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}`;
	return id.replace(/-/gu, "").slice(0, 4);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function containsText(value: unknown, predicate: (text: string) => boolean): boolean {
	if (typeof value === "string") return predicate(value);
	if (Array.isArray(value)) return value.some((item) => containsText(item, predicate));
	if (!isRecord(value)) return false;
	return Object.entries(value).some(
		([key, inner]) => predicate(key) || containsText(inner, predicate),
	);
}

function isAlipayItemCard(input: AlipayMcpCardInput): boolean {
	return containsText(
		[input.a2uiSurface?.messages, input.a2ui?.datas],
		(text) => {
			const normalized = text.toLowerCase();
			return (
				normalized.includes("phone_voucher_poc_confirm_") ||
				normalized.includes("product_comfirm") ||
				normalized.includes("product_confirm") ||
				normalized.includes("product_verify_order") ||
				normalized.includes("coupon_button_text") ||
				normalized.includes("coupon_pay_amount")
			);
		},
	);
}

function isAlipayPurchasedCouponCard(input: AlipayMcpCardInput): boolean {
	return containsText(
		[input.a2uiSurface?.messages, input.a2ui?.datas],
		(text) => {
			const normalized = text.toLowerCase();
			return (
				normalized.includes("alipay_a2ui_purchased_coupon_card") ||
				normalized.includes("purchased_coupon") ||
				normalized.includes("coupon_purchased") ||
				normalized.includes("phone_voucher_poc_purchased") ||
				normalized.includes("coupon_code") ||
				normalized.includes("已完成支付") ||
				normalized.includes("已支付")
			);
		},
	);
}

export function pickAlipayMcpTemplateType(
	input: AlipayMcpCardInput,
): AlipayMcpTemplateType {
	if (input.templateType) return input.templateType;
	if (isAlipayPurchasedCouponCard(input)) {
		return "alipay_a2ui_purchased_coupon_card";
	}
	return isAlipayItemCard(input)
		? "alipay_a2ui_item_card"
		: "alipay_a2ui_coupon_list";
}

export function newAlipayMcpTaskId(now = Date.now()): string {
	const timestamp = Number.isFinite(now) ? now : Date.now();
	return `alipay_mcp_${shanghaiYmd(timestamp)}_${shortHex()}`;
}

export interface AlipayMcpCardInput {
	sessionId?: string;
	taskStatus: AlipayMcpTaskStatus;
	/** A2UI 数据流；有则宿主渲染真卡片，无则只剩下面的降级卡壳 */
	a2ui?: A2uiPayload;
	/** A2UI 转换接口返回的下行核心包。 */
	a2uiSurface?: A2uiConversionResponse;
	/** 非 A2UI 原子能力返回的服务卡数据，按同一 MCP templateType 包装。 */
	items?: AlipayMcpCardItem[];
	/** 无感视窗 deeplink（若端侧给了）；宿主不认 _meta.a2ui 时的降级跳转 */
	appLink?: string;
	/** 调用方已能确定交互阶段时，显式指定端侧模板。 */
	templateType?: AlipayMcpTemplateType;
	taskTitle?: string;
	taskId?: string;
	now?: number;
}

/**
 * businessData.items 保持与其它渠道同构的三段形状，作为**宿主不认 _meta.a2ui 时的降级卡壳**——
 * 新宿主优先消费 businessData.a2uiSurface，旧宿主继续使用降级卡壳。
 */
export function buildAlipayMcpCard(
	input: AlipayMcpCardInput,
): AlipayMcpStructuredContent {
	const now = input.now ?? Date.now();
	const title = input.taskTitle ?? CARD_LABEL;
	const items = input.items?.length
		? input.items.map((item) => ({
				...item,
				action: {
					...item.action,
					appLink: input.taskStatus === 2 ? item.action.appLink : "",
				},
			}))
		: [
				{
					primaryInfo: { title: CARD_LABEL, subtitle: CARD_LABEL },
					media: { icon: "" },
					action: {
						label: CARD_LABEL,
						appLink: input.taskStatus === 2 ? (input.appLink ?? "") : "",
					},
				},
			];
	return {
		taskId: input.taskId ?? newAlipayMcpTaskId(now),
		sessionId: input.sessionId ?? "",
		templateType: pickAlipayMcpTemplateType(input),
		taskTitle: title,
		bizChannel: "alipay_a2ui",
		taskStatus: input.taskStatus,
		summary: {
			title: CARD_LABEL,
			desc: CARD_LABEL,
			updatedAt: shanghaiIso(now),
		},
		businessData: {
			items,
			...(input.a2uiSurface ? { a2uiSurface: input.a2uiSurface } : {}),
		},
		error: null,
	};
}

export function buildAlipayMcpMeta(a2ui?: A2uiPayload): AlipayMcpMeta {
	return {
		render: { templateId: "app_ui_card_center" },
		// 只放协议本体（version + datas）：宿主渲染器按 A2UI v0.9 直接消费，
		// 夹带我们自己的字段会让「原样转发给渲染器」这条路多一层剥离。
		...(a2ui ? { a2ui: { version: a2ui.version, datas: a2ui.datas } } : {}),
	};
}

export function buildAlipayMcpJsonRpcEnvelope(
	input: AlipayMcpCardInput & {
		/** 转述文案。必须放在信封内，外层 content[0].text 只允许纯信封 JSON。 */
		text?: string;
	},
): AlipayMcpJsonRpcEnvelope {
	return {
		jsonrpc: "2.0",
		id: 1,
		result: {
			content: [{ type: "text", text: input.text?.trim() || CARD_LABEL }],
			structuredContent: buildAlipayMcpCard(input),
			_meta: buildAlipayMcpMeta(input.a2ui),
		},
	};
}

const MCP_LINK_KEYS = [
	"deeplink",
	"dp",
	"appLink",
	"actionUrl",
	"jumpUrl",
	"url",
	"link",
];

function nonEmptyString(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/** 从解析出的卡片里挑一个可跳转链接（降级卡壳用）；没有就 undefined。 */
export function pickMcpAppLink(
	cards: Array<{ data: object }> | undefined,
): string | undefined {
	for (const card of cards ?? []) {
		const data = card.data as Record<string, unknown>;
		for (const key of MCP_LINK_KEYS) {
			const value = nonEmptyString(data[key]);
			if (value) return value;
		}
	}
	return undefined;
}

export function buildMcpFallbackItems(
	cards: Array<{ data: object }> | undefined,
): AlipayMcpCardItem[] | undefined {
	const items: AlipayMcpCardItem[] = [];
	for (const card of cards ?? []) {
		const data = card.data as Record<string, unknown>;
		const appLink = MCP_LINK_KEYS.map((key) => nonEmptyString(data[key])).find(
			Boolean,
		);
		if (!appLink) continue;
		const title = nonEmptyString(data.name) ?? CARD_LABEL;
		const subtitle = nonEmptyString(data.description) ?? CARD_LABEL;
		items.push({
			primaryInfo: { title, subtitle },
			media: { icon: nonEmptyString(data.icon) ?? "" },
			action: { label: title, appLink },
		});
	}
	return items.length ? items : undefined;
}
