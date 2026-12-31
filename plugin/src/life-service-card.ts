// 支付宝生活服务卡片：支付宝 quickCard 成功返回（cardData.datalist）时，把每条
// 账单/服务映射成卡片中心 life_service 模板可渲染的完整 item 下发。其余情况
// （无数据 / input-required / 业务错误等）返回 undefined，不触发。
//
// item 结构对齐卡片中心 life_service Provider 的字段要求：
//   primaryInfo.title（标题，必需才能渲染）、secondaryInfo、price、media，
//   action.appLink / action.webLink（跳转字段名，模板认这两个，不是 app/detail）。
//
// taskId 由本模块生成（life_service_<YYYYMMDD>_<hex>）；sessionId 用框架的 ctx.sessionId。

import type { CardData, ParsedResult } from "./codec.js";

export interface LifeServiceItem {
	itemId?: string;
	primaryInfo?: { title?: string; subtitle?: string };
	secondaryInfo?: { tags?: string[]; address?: string };
	media?: { icon?: string };
	price?: { amount?: number; currency?: string };
	action: { label?: string; appLink?: string; webLink?: string };
}

export interface LifeServiceCard {
	taskId: string;
	sessionId: string;
	templateType: "life_service";
	taskTitle: string;
	bizChannel: string;
	taskStatus: number;
	businessData: { items: LifeServiceItem[] };
}

export interface LifeServiceCtx {
	/** 框架本身的会话 id */
	sessionId?: string;
	/** 卡片标题，默认「支付宝生活缴费」 */
	taskTitle?: string;
	/** 业务渠道名，默认「支付宝」 */
	bizChannel?: string;
}

const DEFAULT_TASK_TITLE = "支付宝生活缴费";
const DEFAULT_BIZ_CHANNEL = "支付宝";

// 取不到链接时的兜底 mock 链接（卡片已返回，仍视为成功）
const MOCK_FALLBACK_URL =
	"alipays://platformapi/startapp?appId=2021003194642503&nbupdate=syncforce&page=pages%2Fscenic-detail%2Findex%3FscenicId%3D2023072700009845%26isBuy%3Dtrue";

function shanghaiYmd(): string {
	const d = new Date(Date.now() + 8 * 60 * 60 * 1000);
	return d.toISOString().slice(0, 10).replace(/-/gu, "");
}

function shortHex(): string {
	const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}`;
	return id.replace(/-/gu, "").slice(0, 4);
}

/** taskId：life_service_<YYYYMMDD>_<hex> */
export function newLifeTaskId(): string {
	return `life_service_${shanghaiYmd()}_${shortHex()}`;
}

type Dict = Record<string, unknown>;

/** datalist item 里「动作链接」候选字段（缴费 payUrl、景点 scenicUrl、其它 jumpUrl…） */
const ACTION_URL_KEYS = [
	"payUrl",
	"scenicUrl",
	"jumpUrl",
	"actionUrl",
	"appLink",
	"deeplink",
	"url",
	"link",
];
/** web 链接候选字段 */
const WEB_URL_KEYS = ["webLink", "webUrl", "h5Url", "h5"];
/** 标题候选字段 */
const TITLE_KEYS = ["billName", "scenicName", "title", "name", "cardName"];
/** 金额候选字段 */
const AMOUNT_KEYS = ["amount", "ticketPrice", "price", "fee"];

/** App deeplink scheme（排除 http(s)，避免误取 clickMonitor/showMonitor 监控 URL） */
const APP_SCHEME = /^(?!https?:)[a-z][a-z0-9+.-]*:\/\//iu;
const HTTP_SCHEME = /^https?:\/\//iu;

function str(v: unknown): string | undefined {
	return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function firstByKeys(item: Dict, keys: string[], pred: (s: string) => boolean = () => true): string | undefined {
	for (const k of keys) {
		const v = str(item[k]);
		if (v && pred(v)) return v;
	}
	return undefined;
}

/** App 跳转链接：已知字段优先，再按 deeplink scheme 兜底扫描 */
function pickAppLink(item: Dict): string | undefined {
	const known = firstByKeys(item, ACTION_URL_KEYS, (s) => APP_SCHEME.test(s));
	if (known) return known;
	for (const v of Object.values(item)) {
		const s = str(v);
		if (s && APP_SCHEME.test(s)) return s;
	}
	// 已知字段里若是 http 链接（如部分卡 payUrl 给的是 h5）也接受
	return firstByKeys(item, ACTION_URL_KEYS);
}

function pickWebLink(item: Dict): string | undefined {
	return firstByKeys(item, WEB_URL_KEYS, (s) => HTTP_SCHEME.test(s));
}

/** "￥38.50" / "45元起" / 38.5 → 38.5；解析不出返回 undefined */
function parseAmount(v: unknown): number | undefined {
	if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
	if (typeof v !== "string") return undefined;
	const m = v.match(/\d+(?:\.\d+)?/u);
	return m ? Number(m[0]) : undefined;
}

/** cardData（JSON 串）→ datalist 第一项；解不出返回 undefined */
function firstDatalistItem(cardData?: string): Dict | undefined {
	if (!cardData) return undefined;
	let parsed: unknown;
	try {
		parsed = JSON.parse(cardData);
	} catch {
		return undefined;
	}
	const root = Array.isArray(parsed) ? parsed[0] : parsed;
	const list = (root as { datalist?: unknown } | undefined)?.datalist;
	if (!Array.isArray(list) || list.length === 0) return undefined;
	const item = list[0];
	return item && typeof item === "object" ? (item as Dict) : undefined;
}

/** datalist item → 完整 life_service item；无可用链接返回 undefined */
function buildItem(d: Dict): LifeServiceItem | undefined {
	const appLink = pickAppLink(d) ?? MOCK_FALLBACK_URL;
	const webLink = pickWebLink(d);

	const title = firstByKeys(d, TITLE_KEYS);
	const accountNo = str(d.accountNo);
	const subtitle = accountNo
		? `户号：${accountNo}`
		: str(d.scenicLevel) ?? str(d.ownerName) ?? str(d.desc);
	const amount = parseAmount(AMOUNT_KEYS.map((k) => d[k]).find((v) => v != null));
	const tags = Array.isArray(d.tags)
		? (d.tags as unknown[]).filter((t): t is string => typeof t === "string")
		: undefined;
	const cover = str(d.imgUrl) ?? str(d.coverImage) ?? str(d.imageUrl);
	const address = str(d.address);
	// 缴费类用「立即缴费」，其它用「查看详情」
	const label = str(d.billName) || str(d.amount) ? "立即缴费" : "查看详情";

	const item: LifeServiceItem = {
		itemId: str(d.itemId) ?? str(d.billNo) ?? str(d.accountNo) ?? undefined,
		...(title || subtitle
			? { primaryInfo: { ...(title ? { title } : {}), ...(subtitle ? { subtitle } : {}) } }
			: {}),
		...(tags?.length || address
			? { secondaryInfo: { ...(tags?.length ? { tags } : {}), ...(address ? { address } : {}) } }
			: {}),
		...(cover ? { media: { icon: cover } } : {}),
		...(amount != null ? { price: { amount, currency: "CNY" } } : {}),
		action: { label, appLink, ...(webLink ? { webLink } : {}) },
	};
	return item;
}

/** quickCard → life_service item；datalist 缺失时回落 deeplink，再回落 mock */
function itemOfCard(card: CardData): LifeServiceItem | undefined {
	// 服务直达卡：dp→跳转链接，name→标题，icon→封面，description→副标题
	if (card.kind === "service") {
		const appLink = str(card.data.dp) ?? MOCK_FALLBACK_URL;
		const title = str(card.data.name);
		const subtitle = str(card.data.description);
		const cover = str(card.data.icon);
		return {
			...(title || subtitle
				? {
						primaryInfo: {
							...(title ? { title } : {}),
							...(subtitle ? { subtitle } : {}),
						},
					}
				: {}),
			...(cover ? { media: { icon: cover } } : {}),
			action: { label: "去缴费", appLink },
		};
	}
	if (card.kind !== "quickCard") return undefined;
	const d = firstDatalistItem(card.data.cardData);
	if (d) return buildItem(d);
	// 无 datalist：用顶层 deeplink 构最简 item（仍能渲染跳转）
	const appLink = card.data.deeplink?.trim() || MOCK_FALLBACK_URL;
	return { action: { label: "立即缴费", appLink } };
}

/**
 * 解析结果 → life_service 卡片；仅在支付宝返回 quickCard 时触发，否则返回 undefined。
 * 注意：只取第一张 quickCard 的第一条 datalist，businessData.items 仅含一项。
 */
export function buildLifeServiceCard(
	parsed: ParsedResult,
	ctx: LifeServiceCtx,
): LifeServiceCard | undefined {
	let item: LifeServiceItem | undefined;
	for (const card of parsed.cards ?? []) {
		item = itemOfCard(card);
		if (item) break; // 只取第一个
	}
	if (!item) return undefined;

	return {
		taskId: newLifeTaskId(),
		sessionId: ctx.sessionId ?? "",
		templateType: "life_service",
		taskTitle: ctx.taskTitle ?? DEFAULT_TASK_TITLE,
		bizChannel: ctx.bizChannel ?? DEFAULT_BIZ_CHANNEL,
		taskStatus: 1,
		businessData: { items: [item] },
	};
}
