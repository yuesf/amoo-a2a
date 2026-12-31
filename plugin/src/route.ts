// target 路由（校验模型所选 + 关键词兜底）+ 工具层错误码归一为友好文案。纯函数。

import type { Config } from "./config.js";

/** 合法 target id，或 "unclear"（execute 自然语言澄清） */
export type Target = string;
export const UNCLEAR = "unclear" as const;

const TARGET_ALIASES: Record<string, string> = {};

const ALIPAY_XUI_FORCE_KEYWORDS = [
	"淘票票",
	"电影票",
	"演出票",
	"演唱会票",
	"脱口秀票",
];

function isAlipayXuiForcedTask(text: string): boolean {
	const normalized = text.replace(/\s+/gu, "");
	return (
		ALIPAY_XUI_FORCE_KEYWORDS.some((keyword) =>
			normalized.includes(keyword),
		) ||
		/(?:充|充值).{0,12}话费/u.test(normalized) ||
		/话费.{0,12}(?:充|充值)/u.test(normalized)
	);
}

export function normalizeTargetAlias(
	target: string | undefined,
): string | undefined {
	const picked = target?.trim();
	if (!picked) return undefined;
	return TARGET_ALIASES[picked] ?? picked;
}

/**
 * 决定 target：
 *  ① 支付宝阿宝关键词命中时优先走 alipay_xui，修正模型把自动执行任务误选成 alipay
 *  ② 模型给的 modelTarget 命中 cfg.targets → 直接用（main agent 优先）
 *  ③ 否则关键词兜底：扫各 target 的 keywords，命中即用
 *  ④ 否则 allowByDefault ? defaultTarget : "unclear"
 */
export function resolveTarget(
	modelTarget: string | undefined,
	task: string,
	cfg: Config,
): Target {
	const picked = normalizeTargetAlias(modelTarget);
	const text = task.trim();
	if (picked && cfg.targets[picked] && picked !== "alipay") return picked;
	if (text && cfg.targets.alipay_xui && isAlipayXuiForcedTask(text)) {
		return cfg.targets.alipay_xui.id;
	}

	const abaoTarget = cfg.targets.alipay_xui;
	const alipayTarget = cfg.targets.alipay;
	const alipayMatched =
		text &&
		alipayTarget?.keywords.some((keyword) => keyword && text.includes(keyword));
	if (
		text &&
		!alipayMatched &&
		abaoTarget &&
		abaoTarget.keywords.some((keyword) => keyword && text.includes(keyword))
	) {
		return abaoTarget.id;
	}

	if (picked && cfg.targets[picked]) return picked;

	if (text) {
		for (const t of Object.values(cfg.targets)) {
			if (t.keywords.some((kw) => kw && text.includes(kw))) return t.id;
		}
	}

	if (
		cfg.allowByDefault &&
		cfg.defaultTarget &&
		cfg.targets[cfg.defaultTarget]
	) {
		return cfg.defaultTarget;
	}
	return UNCLEAR;
}

export type ErrSemantic =
	| "rejected" // 设备/能力不支持，重试无意义
	| "timeout" // 超时，可稍后重试
	| "busy" // 限流/繁忙，稍后重试大概率恢复
	| "config" // 接入期配置错误（缺 meta 等），需人工介入，对外仍归一为「不可用」
	| "transport" // node 连不上 / 工具层信封缺失，链路问题
	| "device_offline" // 目标设备不在线：请求未下发，不该说成服务端问题
	| "device_capability" // 目标设备不支持当前 node command
	| "unavailable"; // 其余工具层/服务端错误

/**
 * 工具层错误码 → 语义（码值不外泄，只用于选文案/记日志）。
 * 分段依据（工具层约定，非 HTTP）：
 *   1002 设备侧通用失败 / 1003 设备不支持
 *   2001 限流/繁忙
 *   3xxx 请求侧（参数/鉴权/配置）→ 视为 config
 *   4xxx 上游/渠道侧失败 / 5xxx 服务端内部错误 → unavailable
 *   6001 整体超时 / 7001 传输层归一码 / 7002 设备离线 / 7003 节点能力缺失
 */
export function classifyError(code: number): ErrSemantic {
	if (code === 1003) return "rejected"; // 设备不支持（Android<9）
	if (code === 6001) return "timeout"; // 整体超时
	if (code === 2001) return "busy"; // 限流/繁忙
	if (code === 7001) return "transport"; // node 连不上 / 信封缺失
	if (code === 7002) return "device_offline"; // 设备不在线（DEVICE_OFFLINE_ERR），未下发
	if (code === 7003) return "device_capability"; // 命中节点但不支持目标 command
	if (code >= 3000 && code < 4000) return "config"; // 请求侧：参数/鉴权/配置
	return "unavailable"; // 1002/4xxx/5xxx 及未知码
}

/**
 * 工具层错误码 → 稳定的诊断标签（英文短码，仅用于日志/埋点定位，绝不外露给用户）。
 * 与 friendlyError 的文案解耦：文案可合并，标签保持细粒度，方便按标签聚合排查。
 */
export function errorLabel(code: number): string {
	if (code === 1003) return "device_unsupported";
	if (code === 1002) return "device_failed";
	if (code === 2001) return "rate_limited";
	if (code === 6001) return "timeout";
	if (code === 7001) return "transport";
	if (code === 7002) return "device_offline";
	if (code === 7003) return "device_capability";
	if (code >= 3000 && code < 4000) return "bad_request";
	if (code >= 4000 && code < 5000) return "upstream_error";
	if (code >= 5000 && code < 6000) return "server_error";
	return "unknown";
}

/** 工具层错误码 → 友好文案（不含码值/协议/渠道字样） */
export function friendlyError(code: number): string {
	switch (classifyError(code)) {
		case "rejected":
			return DEVICE_UNSUPPORTED_TEXT;
		case "timeout":
			return TIMEOUT_TEXT;
		case "busy":
			return BUSY_TEXT;
		case "config":
		case "transport":
		case "unavailable":
			return SERVICE_UNAVAILABLE_TEXT;
		case "device_offline":
			return DEVICE_OFFLINE_TEXT;
		case "device_capability":
			return DEVICE_CAPABILITY_TEXT;
	}
}

/** 未安装支付宝：端侧传输层 code=7001 且 message 含「安装」 */
export const NOT_INSTALLED_TEXT = "请先去安装支付宝再使用哦";
/** 未登录支付宝：A2A 帧 error.code=105 / message=noLogin */
export const NOT_LOGGED_IN_TEXT = "请先去登录支付宝，再回来使用哦";

/** 传输层失败是否为「未安装支付宝」：端侧用 7001 + 含「安装」的 message 表达 */
export function isNotInstalled(code: number, message?: string): boolean {
	return (
		code === 7001 && typeof message === "string" && message.includes("安装")
	);
}

/** A2A 业务 error 是否为「未登录」：code 105 或 message 含 noLogin */
export function isNotLoggedIn(
	errorCode?: number,
	errorMessage?: string,
): boolean {
	return errorCode === 105 || /nologin/i.test(errorMessage ?? "");
}

// ── 面向用户的错误文案（插件统一定义，不含码值/协议/渠道技术字样）──────────────
export const SERVICE_UNAVAILABLE_TEXT = "服务暂时不可用，请稍后再试。";
/** 设备不在线：请求根本没下发，别把它说成支付宝/服务端的问题。 */
export const DEVICE_OFFLINE_TEXT = "设备当前不在线，请确认设备已连接后再试。";
export const DEVICE_CAPABILITY_TEXT =
	"当前设备不支持该调用，请换支持该能力的设备后再试。";
export const TIMEOUT_TEXT = "请求超时了，请稍后再试一次。";
export const TRIGGERED_PENDING_RESULT_TEXT =
	"已帮你触发执行，但暂时还没收到完成结果，稍后可以再确认或重试。";
export const BUSY_TEXT = "当前使用人数较多，请稍后再试一次。";
export const DEVICE_UNSUPPORTED_TEXT = "当前设备暂不支持该功能。";
/** 执行没成（17102 rejected）：按「失败、可重试」措辞。 */
export const EXEC_FAILED_TEXT = "这次没能执行成功，可以再试一次。";
export const ALIPAY_UNSUPPORTED_TEXT = "支付宝不支持。";
export const PROVIDER_FAILED_TEXT = "支付宝处理时出现了点问题，请稍后再试。";
export const BUSINESS_ERROR_TEXT = "这个请求没能办成，请稍后再试。";
export const ABAO_BUSY_TEXT =
	"支付宝阿宝上一个任务还在执行，请等待完成后再试。";
/** 17101 需补充信息时，若解析不出支付宝的具体提示，用此回落引导补资料 */
export const NEED_MORE_INFO_TEXT = "请补充一下相关信息，我再帮你继续。";
export const ABAO_AUTH_REQUIRED_TEXT = "请先在支付宝里完成授权，再回来使用哦";
export const LBS_AUTH_REQUIRED_TEXT =
	"请先开启支付宝的定位权限，我才能帮你办这件事哦";
export const CANCELED_TEXT = "这次操作已取消。";

/**
 * 设备端 AppFunction（proxy_third_party_ability_alipay_life_service）返回的
 * AlipayLifeServiceResult.code → 面向用户文案 + 诊断 label。
 * 仅用于 source==="appfunction" 的非 0 业务码；17101（需补充信息，input-required）由 pipeline
 * 当多轮交互处理、不走此函数（这里的 17101 分支仅作防御性兜底）。label 用 af_ 前缀，与传输层区分来源。
 *
 * 码段（AlipayLifeServiceResult，见能力返回码约定）：
 *   1000x 入参错(target/payload/base64) · 110xx 证书链/设备 · 12xxx 握手(ASL 2xxx)
 *   13xxx 对端证书(ASL 3xxx) · 14xxx 加密(ASLWrite) · 15xxx 解密(ASLRead) · 16001 超时
 *   17xxx App/A2A 业务(未安装/未登录/state) · 18xxx IPC/桥接/未知 ASL
 */
export function mapAppFunctionError(code: number): {
	text: string;
	errorLabel: string;
} {
	switch (code) {
		case 17001: // APP_NOT_INSTALLED
			return { text: NOT_INSTALLED_TEXT, errorLabel: "not_installed" };
		case 17002: // APP_NOT_LOGIN（A2A error 帧 noLogin=105）
			return { text: NOT_LOGGED_IN_TEXT, errorLabel: "not_logged_in" };
		case 17101: // A2A_INPUT_REQUIRED（正常由 pipeline 当多轮交互，此处防御）
			return { text: NEED_MORE_INFO_TEXT, errorLabel: "input_required" };
		case 17102: // A2A_REJECTED（state=rejected）
			return { text: EXEC_FAILED_TEXT, errorLabel: "af_rejected" };
		case 17103: // A2A_FAILED（state=failed）
			return { text: PROVIDER_FAILED_TEXT, errorLabel: "af_provider_failed" };
		case 17104: // A2A_BUSINESS_ERROR（非 noLogin 的其它 A2A error 帧）
			return { text: BUSINESS_ERROR_TEXT, errorLabel: "af_business_error" };
		case 17105: // A2A_INCOMPLETE（无卡片且终态空/submitted/working）
			return { text: PROVIDER_FAILED_TEXT, errorLabel: "af_incomplete" };
		case 17106:
			return { text: ABAO_AUTH_REQUIRED_TEXT, errorLabel: "af_abao_auth" };
		case 17107:
			return { text: LBS_AUTH_REQUIRED_TEXT, errorLabel: "af_lbs_auth" };
		case 17108:
			return { text: ALIPAY_UNSUPPORTED_TEXT, errorLabel: "af_unsupported" };
		case 17109:
			return { text: PROVIDER_FAILED_TEXT, errorLabel: "af_abao_failed" };
		case 17110:
			return { text: CANCELED_TEXT, errorLabel: "af_canceled" };
		case 17111:
			return { text: ABAO_BUSY_TEXT, errorLabel: "af_abao_busy" };
		case 16001: // TIMEOUT
			return { text: TIMEOUT_TEXT, errorLabel: "af_timeout" };
		case 11003: // DEVICE_NOT_SUPPORTED（SDK_INT<28）
			return {
				text: DEVICE_UNSUPPORTED_TEXT,
				errorLabel: "af_device_unsupported",
			};
		case 11002: // CERT_CHAIN_FAIL
			return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_cert_error" };
	}
	// 区段兜底（均归「服务暂时不可用」，label 细分便于按段聚合排查）
	if (code >= 10000 && code < 11000)
		// 10001/10002/10003 入参错
		return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_bad_request" };
	if (code >= 11000 && code < 12000)
		// 其它证书链/设备类
		return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_cert_error" };
	if (code >= 12000 && code < 14000)
		// 12xxx 握手 + 13xxx 对端证书（ASL 2xxx/3xxx）
		return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_handshake_error" };
	if (code >= 14000 && code < 15000)
		// 加密（ASLWrite）
		return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_encrypt_error" };
	if (code >= 15000 && code < 16000)
		// 解密（ASLRead）
		return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_decrypt_error" };
	if (code >= 18000 && code < 19000)
		// IPC/桥接/未知 ASL
		return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_bridge_error" };
	return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_unknown" };
}
