/** WeChat Card Center envelope for install/upgrade-required states. */

export const WECHAT_CARD_TEMPLATE_TYPE = "wechat";
export const WECHAT_CARD_RENDER_TEMPLATE_ID = "app_ui_card_center";
export const WECHAT_UNINSTALLED_TASK_STATUS = 90;
export const WECHAT_APP_NAME = "微信";
export const WECHAT_APP_ID = "com.tencent.mm";
export const WECHAT_UNINSTALLED_TEXT = "未安装微信";
export const WECHAT_VERSION_TOO_LOW_TEXT = "微信版本过低，请升级微信";

export interface WechatInstallButton {
	label?: string;
	appLink?: string;
}

export interface WechatUninstalledStructuredContent {
	templateType: typeof WECHAT_CARD_TEMPLATE_TYPE;
	taskId: string;
	taskStatus: typeof WECHAT_UNINSTALLED_TASK_STATUS;
	bizChannel: typeof WECHAT_CARD_TEMPLATE_TYPE;
	businessData: {
		appName: string;
		appId: string;
		statusText: string;
		primaryButton: WechatInstallButton;
	};
}

export interface WechatCardEnvelope {
	content: [{ type: "text"; text: string }];
	structuredContent: WechatUninstalledStructuredContent;
	_meta: {
		render: { templateId: typeof WECHAT_CARD_RENDER_TEMPLATE_ID };
	};
}

export interface WechatTaskIdContext {
	sessionId?: string;
	sessionKey?: string;
	toolCallId?: string;
}

function firstNonEmpty(...values: Array<string | undefined>): string {
	for (const value of values) {
		if (typeof value === "string" && value.trim()) return value.trim();
	}
	return "";
}

function safeTaskIdPart(value: string): string {
	const normalized = value
		.trim()
		.replace(/[^a-zA-Z0-9_.-]+/gu, "_")
		.replace(/^_+|_+$/gu, "");
	return normalized.slice(0, 96);
}

function randomPart(): string {
	const randomUuid = globalThis.crypto?.randomUUID?.();
	if (randomUuid) return randomUuid.replace(/-/gu, "").slice(0, 12);
	return `${Date.now().toString(36)}${Math.floor(Math.random() * 1e8).toString(36)}`;
}

/**
 * Generate a task id that remains stable for a session when session metadata
 * is available. A tool-call id or random suffix is only a fallback for
 * contexts that do not expose a session identifier.
 */
export function newWechatTaskId(ctx: WechatTaskIdContext = {}): string {
	const stablePart = safeTaskIdPart(
		firstNonEmpty(ctx.sessionId, ctx.sessionKey, ctx.toolCallId),
	);
	return `wx_session_${stablePart || randomPart()}`;
}

export interface BuildWechatUninstalledCardInput extends WechatTaskIdContext {
	taskId?: string;
	statusText?: string;
	contentText?: string;
	appName?: string;
	appId?: string;
	primaryButton?: WechatInstallButton;
}

/**
 * Build the protocol's UNINSTALLED (taskStatus=90) CardEnvelope.
 *
 * `appLink` is intentionally omitted by default: the device-side card
 * provider supplies its documented market:// fallback when no cloud link is
 * configured.
 */
export function buildWechatUninstalledCard(
	input: BuildWechatUninstalledCardInput = {},
): WechatCardEnvelope {
	const statusText = input.statusText?.trim() || WECHAT_UNINSTALLED_TEXT;
	const contentText = input.contentText?.trim() || statusText;
	return {
		content: [{ type: "text", text: contentText }],
		structuredContent: {
			templateType: WECHAT_CARD_TEMPLATE_TYPE,
			taskId: input.taskId?.trim() || newWechatTaskId(input),
			taskStatus: WECHAT_UNINSTALLED_TASK_STATUS,
			bizChannel: WECHAT_CARD_TEMPLATE_TYPE,
			businessData: {
				appName: input.appName?.trim() || WECHAT_APP_NAME,
				appId: input.appId?.trim() || WECHAT_APP_ID,
				statusText,
				primaryButton: {
					label: input.primaryButton?.label?.trim() || "安装",
					...(input.primaryButton?.appLink?.trim()
						? { appLink: input.primaryButton.appLink.trim() }
						: {}),
				},
			},
		},
		_meta: {
			render: { templateId: WECHAT_CARD_RENDER_TEMPLATE_ID },
		},
	};
}

/**
 * `WxVersionTooLow` reuses the protocol's taskStatus=90 card, but presents an
 * upgrade-specific status and button instead of telling an installed user to
 * install WeChat.
 */
export function buildWechatVersionTooLowCard(
	input: BuildWechatUninstalledCardInput = {},
): WechatCardEnvelope {
	return buildWechatUninstalledCard({
		...input,
		statusText: input.statusText?.trim() || WECHAT_VERSION_TOO_LOW_TEXT,
		contentText: input.contentText?.trim() || WECHAT_VERSION_TOO_LOW_TEXT,
		primaryButton: {
			...input.primaryButton,
			label: input.primaryButton?.label?.trim() || "升级",
		},
	});
}
