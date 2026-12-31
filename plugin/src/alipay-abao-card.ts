import { buildCardEnvelope, type CardRenderEnvelope } from "./card-envelope.js";

export interface AlipayAbaoCardItem {
	primaryInfo: { title: string; subtitle: string };
	media: { icon: string };
	action: { label: string; appLink: string };
}

export type AlipayAbaoTaskStatus = 1 | 2;

export interface AlipayAbaoStructuredContent {
	taskId: string;
	sessionId: string;
	templateType: "alipay_xui";
	taskTitle: string;
	bizChannel: "alipay_xui";
	taskStatus: AlipayAbaoTaskStatus;
	summary: { title: string; desc: string; updatedAt: string };
	businessData: { items: AlipayAbaoCardItem[] };
	error: null;
}

export type AlipayAbaoJsonRpcEnvelope =
	CardRenderEnvelope<AlipayAbaoStructuredContent>;

const CARD_LABEL = "支付宝阿宝";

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

export function newAlipayAbaoTaskId(now = Date.now()): string {
	const timestamp = Number.isFinite(now) ? now : Date.now();
	return `alipay_xui_${shanghaiYmd(timestamp)}_${shortHex()}`;
}

export function buildAlipayAbaoCard(input: {
	sessionId?: string;
	taskStatus: AlipayAbaoTaskStatus;
	appLink?: string;
	items?: AlipayAbaoCardItem[];
	taskTitle?: string;
	taskId?: string;
	now?: number;
}): AlipayAbaoStructuredContent {
	const now = input.now ?? Date.now();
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
		taskId: input.taskId ?? newAlipayAbaoTaskId(now),
		sessionId: input.sessionId ?? "",
		templateType: "alipay_xui",
		taskTitle: input.taskTitle ?? CARD_LABEL,
		bizChannel: "alipay_xui",
		taskStatus: input.taskStatus,
		summary: {
			title: CARD_LABEL,
			desc: CARD_LABEL,
			updatedAt: shanghaiIso(now),
		},
		businessData: { items },
		error: null,
	};
}

export function buildAlipayAbaoJsonRpcEnvelope(input: {
	sessionId?: string;
	taskStatus: AlipayAbaoTaskStatus;
	appLink?: string;
	items?: AlipayAbaoCardItem[];
	taskTitle?: string;
	taskId?: string;
	now?: number;
	/** 转述文案。必须放在信封内，外层 content[0].text 只允许纯信封 JSON。 */
	text?: string;
}): AlipayAbaoJsonRpcEnvelope {
	return buildCardEnvelope({
		structuredContent: buildAlipayAbaoCard(input),
		text: input.text,
		fallbackText: CARD_LABEL,
	});
}

const ABAO_LINK_KEYS = [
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

export function pickAbaoAppLink(
	cards: Array<{ data: object }> | undefined,
): string | undefined {
	for (const card of cards ?? []) {
		const data = card.data as Record<string, unknown>;
		for (const key of ABAO_LINK_KEYS) {
			const value = nonEmptyString(data[key]);
			if (value) return value;
		}
	}
	return undefined;
}

export function buildAbaoFallbackItems(
	cards: Array<{ data: object }> | undefined,
): AlipayAbaoCardItem[] | undefined {
	const items: AlipayAbaoCardItem[] = [];
	for (const card of cards ?? []) {
		const data = card.data as Record<string, unknown>;
		const appLink = ABAO_LINK_KEYS.map((key) => nonEmptyString(data[key])).find(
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
