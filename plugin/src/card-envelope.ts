// 卡片渲染信封：工具返回值直接承载卡片，端侧读根节点的 structuredContent / _meta 自动渲染，
// 云端不再下发（曾经的两跳「模型 exec 跑 cardRenderCommand → ability.call」协议已废弃）。
//
// 两种 templateType 共用同一个壳：
//   alipay_xui  —— 支付宝阿宝（见 alipay-abao-card.ts）
//   life_service —— 服务直达的缴费/服务卡（见 life-service-card.ts）
// 端侧渲染入口是 _meta.render.templateId="app_ui_card_center"，templateType 决定内部模板。

export interface CardRenderEnvelope<T> {
	jsonrpc: "2.0";
	id: 1;
	result: {
		content: [{ type: "text"; text: string }];
		structuredContent: T;
		_meta: { render: { templateId: "app_ui_card_center" } };
	};
}

/**
 * 包信封。`text` 是给用户看的转述文案——必须放在信封**内**（result.content[0].text），
 * 外层 content[0].text 只允许纯信封 JSON（粘自然语言前缀会让宿主 JSON.parse 失败、卡片
 * 静默丢失，2026-08-19 领肥料事故）。text 为空时回落 fallbackText，不留空串。
 */
export function buildCardEnvelope<T>(input: {
	structuredContent: T;
	text?: string;
	fallbackText: string;
}): CardRenderEnvelope<T> {
	return {
		jsonrpc: "2.0",
		id: 1,
		result: {
			content: [
				{ type: "text", text: input.text?.trim() || input.fallbackText },
			],
			structuredContent: input.structuredContent,
			_meta: { render: { templateId: "app_ui_card_center" } },
		},
	};
}
