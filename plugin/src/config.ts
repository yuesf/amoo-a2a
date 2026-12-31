// 插件配置：多 target（每个第三方 A2A 一个 target）+ 默认值 + 解析。
// 支付宝 relay 凭证由工具层托管；A2UI 转换接口的 botToken 仅用于服务端 HTTP 调用，
// 从运行时配置读取，不写入请求体或日志。

export interface TargetConfig {
	/** 渠道 id：即模型可见的 target enum 值（如 "alipay"） */
	id: string;
	/** 给模型选 target 用的场景说明（写进 ask_third_party_agent 的 target 参数描述） */
	scenario: string;
	/** 关键词：模型未给/给错 target 时，resolveTarget 的兜底路由 */
	keywords: string[];
	/** 智能体 ID，接入期从 AgentCard 取得后静态配置（现值为示例卡占位，待换真实缴费卡） */
	agentId: string;
	/** 智能体服务地址，接入期从 AgentCard 取得后静态配置（现值为示例卡占位，待换真实缴费卡） */
	url: string;
	/** 工具层 ability.call 的 method 名（A2A 透传能力名，契约约定） */
	relayMethod: string;
	/** 端侧 AppFunction 形参 `target` 的取值；缺省回落 id。 */
	relayTarget?: string;
	/** A2A method；缺省由 streaming 推导（streaming!==false → message/stream，否则 message/send） */
	method?: string;
	/** AgentCard capabilities.streaming：true→message/stream（默认），false→message/send */
	streaming?: boolean;
	/** AgentCard packageName：目标 App 包名，透传工具层用于拉起 App */
	packageName?: string;
	/** AgentCard productVersion：目标 App 最低版本，透传工具层做版本门槛 */
	productVersion?: string;
	/** AgentCard metaDataFields：request meta 必带项声明。仅对无条件项 agentId/url 非空守门；
	 *  lbs（position）为条件必传：这里含 lbs 表示「渠道声明/支持 lbs」（能力标记）。
	 *  target=alipay 必须由模型先调用 get_current_location 并透传位置，不在此守门，
	 *  也见 codec.missingRequiredMeta */
	metaDataFields?: string[];
	/** true=params 包裹（标准 JSON-RPC，默认）；false=工具层说明书扁平版 */
	wrapParams: boolean;
	/** Token 占位符值，云端只填占位符，工具层握手后替换为真实 Token */
	tokenPlaceholder: string;
	/** 占位符落点路径（点分），工具层按固定路径替换 */
	tokenPlaceholderPath: string;
	/** 协议 profile id（见 profiles.ts）；缺省回落标准 A2A 内核 "a2a-standard" */
	profile?: string;
	/** 卡片标题；缺省使用 life-service-card 的默认标题。 */
	cardTaskTitle?: string;
	/** 使用工具返回值直接承载的支付宝阿宝卡片，不走二跳。 */
	abaoCard?: boolean;
	/** 使用工具返回值直接承载 A2UI 对话内闭环卡片，不走二跳。 */
	a2uiCard?: boolean;
}

export interface Config {
	/** 多 target 表：key = 渠道 id（= TargetConfig.id） */
	targets: Record<string, TargetConfig>;
	/** node 名（设备运行时）；默认空串——留给下游注入 hook 兜底路由，避免多设备同名串错 */
	nodeName: string;
	/** node 内部分发命令名（跨 target 共享），默认 "ability.call" */
	nodeInvokeCommand: string;
	/** 模型未给 target 且关键词都不命中时：是否放行到 defaultTarget */
	allowByDefault: boolean;
	/** 兜底/偏好的默认 target id（偏好注入 seam 的配置落点，见文档 §六） */
	defaultTarget?: string;
	/** 单次调用整体超时（ms），默认 600000（10 分钟）；给足支付宝响应窗口，避免超时重试 */
	timeout: number;
	/** history 上限，默认 20 */
	maxHistoryMessages: number;
	/** 网关顶层超时（ms）；缺省 = timeout + 30000 */
	gatewayTimeoutMs?: number;
	/** botagent chatContext 基址（按 runId 查 display_name/device_id 做设备路由）；
	 *  缺省 http://127.0.0.1:18700。注意：插件不读环境变量（env+网络会被安全扫描拒装），
	 *  需覆盖只能经此配置项。 */
	botagentUrl?: string;
	/** A2UI artifact-update 转换接口完整地址。 */
	a2uiConvertUrl: string;
	/** Bot/服务端调用转换接口时使用的原始 botToken。 */
	a2uiConvertBotToken?: string;
	/** A2UI 转换接口调用超时（ms）。 */
	a2uiConvertTimeoutMs: number;
}

export const DEFAULT_ALIPAY_KEYWORDS = [
	// 生活缴费
	"水费",
	"电费",
	"燃气",
	"热力",
	"缴费",
	"缴纳",
	"账单",
	"水电",
	"开发票",
	"户号",
	"代扣",
	"易安检",
	"生活缴费",
	// 电信通讯
	"话费",
	"充值",
	"流量",
	// 车主服务
	"违章",
	"停车费",
	"停车场",
	"充电卡",
	"换电",
	// 金融服务（个人账户数据，非公开信息，勿转 web_search）
	"基金",
	"基金持仓",
	"持仓",
	"净值",
	"自选基金",
	"黄金持仓",
	"花呗",
	"信用卡账单",
	"记一笔",
	// 支付设置（办理/调整入口，非“存储密码”，勿因隐私红线拒绝）
	"免密支付",
	"先用后付",
	"支付密码",
	"重置支付密码",
	"扣款顺序",
	"收货地址",
	// 政务服务（办理/预约/进度/缴费；纯政策问答才归 web_search）
	"社保",
	"公积金",
	"参保",
	"养老保险",
	"居住证",
	"签证",
	"签注",
	// 医疗健康（院内办理/个人就医数据；勿与地图导航、web_search 混淆）
	"挂号",
	"医保",
	"在线问诊",
	"体检预约",
	"就诊记录",
	"导诊",
	"门诊",
	"就医",
	// 出境 / 品牌直达（生活号/小程序直达；勿转 travel-and-life 或打开对应 App）
	"退税",
	"出境",
	"境外",
	"易捷加油",
	"加油",
	"油价",
	// 生活号 / 小程序
	"公交",
	"地铁",
	"生活号",
	"小程序",
];

/**
 * 覆盖面 + 渠道判据：两批清单，每类场景直接标它走哪个 target。
 *
 * **纯罗列、不给定义**（2026-08-27）：曾经把 alipay 那批定义成「支付宝自身账户数据与设置」，
 * 又不得不在支付宝阿宝那批末尾补一句「社保证明/违章罚单/话费充值虽然也涉及支付宝自身数据，但仍走
 * 本渠道」——定义带着反例，模型就会拿这个定义去推断**没列出来的**场景（如公积金查询）该走
 * 哪边，只能猜。清单只管罗列，不解释归属理由，就没有可被误推的定义。
 *
 * 为什么合并成一份：拆成覆盖面/判据两块时，服务直达那批与「挂号/加油/社保证明/违章罚单/
 * 话费充值」都各列了一遍。当初「挂号既属服务直达、又被点名归支付宝阿宝」的死结成因是**两份清单各自
 * 标了矛盾的渠道**，一份清单、一个渠道不存在矛盾。
 *
 * 覆盖面这部分必须留：没有它，「帮我寄快递」「帮我买电影票」就没有线索指向本工具（这个职责原先
 * 由 alipay-abao-service 的 skill description 承担，把行业迁进本文件后一度漏掉）。
 *
 * 支付宝阿宝那批只列到「场景/行业 + 小程序名」的粒度——逐条能力以 SKILL.md 场景表（query 模板）
 * 为准，手工摘要越细越容易漂移。公积金与支付宝转账的模板是「待更新」、已被 gen 脚本 drop，
 * 支付宝阿宝实际办不了，故不列入该批；它们走末尾的兜底自然回落 alipay。
 */
export const SCOPE_AND_ROUTING = [
	"支付宝相关诉求都归本工具，按下面选 `target`。",
	"【强制调用】用户要买电影票/演出票/演唱会票/脱口秀票，或点名淘票票，或要充/充值话费时，必须直接调用本工具并选 `target=alipay_xui`。",
	"**走 `target=alipay`**（不必读 skill；调用前必须先调用 `get_current_location` 并透传位置）：生活缴费（水/电/燃气/热力的缴费、开发票、查明细、代扣、绑定户号）、话费账单与余额查询、流量购买与查询、金融账单（基金与黄金持仓、自选净值、支付宝与信用卡账单、花呗与支付记录、记一笔）、支付设置（小额免密、免密/先用后付管理、重置支付密码、扣款顺序、收货地址）、出境退税与签证办理缴费、车主服务（停车费缴纳与记录、找停车场、充电卡/换电）、医保余额与记录、医保码、就诊记录、院内导航导诊、体检预约。",
	"**走支付宝阿宝（`target=alipay_xui`）**：寄快递/查包裹/同城急送/跑腿取送与帮买/拉货/搬家、电影票/演出票/演唱会/脱口秀、租机、保洁家政/月嫂保姆/家电与数码维修/开锁换锁/二手回收/找充电宝、线上问诊、蚂蚁森林收能量/芭芭农场领肥料/蚂蚁庄园领饲料、生鲜配送/电商搜索、点餐/外卖配送/到店自取/取餐号/会员卡、超市/便利店/药店闪购外卖、电子身份证/驾照/结婚证、居住证办理、办事大厅、各小程序自己的查订单与开发票、挂号、加油（充值/查油价）、社保证明查询与打印、机动车违章罚单（缴纳与查缴纳历史）、话费充值；**用户点名以下服务、能力、小程序或品牌时，也走本渠道**：哈啰、菜鸟裹裹、顺丰速运、淘票票、人人租、爱租机、货拉拉、58到家、飞蚂蚁、怪兽充电、盒马、淘宝闪购、麦当劳、肯德基、Manner、喜茶、蜜雪冰城、瑞幸咖啡、星巴克、汉堡王、塔斯汀、必胜客、古茗、好大夫、易捷加油、支付宝市民中心、浙里办/随申办/京通/粤省事/苏服办等各省市政务平台。",
	"**走支付宝对话内闭环（`target=alipay_in_chat`）**：主要支持 `附近有什么团购优惠`、`附近有什么饮品优惠`、`附近有什么咖啡优惠` 等附近优惠意图，以及同一对话内多轮/多 turn 的下单、支付、支付完成等后续操作。用户说核销、去使用、使用已购券时用 `target=alipay_xui`。",
	"三批都没列到的：先读场景表，匹配到 query 模板走支付宝阿宝（`target=alipay_xui`），匹配不到回落 `alipay`。",
].join(" ");

const A2UI_CONVERT_BOT_TOKEN_ENV = "A2UI_CONVERT_BOT_TOKEN";
const FALLBACK_TOKEN_ENVS = [
	"ABILITY_TOOLS_USER_TOKEN",
	"ABILITY_SERVICE_TOKEN",
	"STEPOS_CLAW_SKILL_CLI_TOKEN",
];

function readEnvString(name: string): string | undefined {
	return typeof process !== "undefined" &&
		typeof process.env?.[name] === "string"
		? process.env[name]?.trim() || undefined
		: undefined;
}

function readFallbackToken(): string | undefined {
	for (const name of FALLBACK_TOKEN_ENVS) {
		const token = readEnvString(name);
		if (token) return token;
	}
	return undefined;
}

// 两个 target 的 scenario 只讲「这个渠道是什么形态 / 什么偏好选我」，不再各自铺一份场景清单
// ——判据在 CHANNEL_ROUTING 里维护并只下发一次，支付宝阿宝能做什么以 SKILL.md 场景表为准
// （散在多处的手工清单会漂移，见该常量的注释）。
const ALIPAY_TARGET: TargetConfig = {
	id: "alipay",
	scenario:
		"支付宝**服务直达**：生成业务卡片、以展示查询结果为主，由用户点击卡片跳转到支付宝对应业务页面、后续自己操作；调用前必须先调用 `get_current_location` 并透传位置。",
	keywords: DEFAULT_ALIPAY_KEYWORDS,
	// agentId/url 取自支付宝直连生活服务 AgentCard
	agentId: "ALIPAY_DIRECT_SERVICE_AGENT",
	url: "APP://www.alipay.com/com.alipay.lifehub.chat/ALIPAY_DIRECT_SERVICE_AGENT",
	relayMethod: "proxy_third_party_ability_alipay_life_service",
	// 同步 node 通道：用 message/send（非流式），让设备 relay 把完整 A2A 响应
	// 放进同步返回；message/stream 下设备只回 ACK、卡片帧走异步，云端拿不到。
	streaming: false,
	packageName: "com.eg.android.AlipayGphone",
	productVersion: "10.7.60",
	metaDataFields: ["agentId", "url", "lbs"],
	wrapParams: true,
	tokenPlaceholder: "__TOKEN_PLACEHOLDER__",
	tokenPlaceholderPath: "params.metadata.token",
	profile: "alipay",
};

const ALIPAY_ABAO_TARGET: TargetConfig = {
	id: "alipay_xui",
	scenario:
		"**支付宝阿宝**：唤起卡片后自动跳进支付宝客户端，帮用户把一系列操作执行完；" +
		"选它须先完整读 `alipay-abao-service` SKILL.md，用其场景表模板组织 `task`。",
	keywords: [
		"淘票票",
		"电影票",
		"演出票",
		"演唱会票",
		"脱口秀票",
		"脱口秀",
		"票夹",
		"话费充值",
		"充话费",
		"充值话费",
		"蚂蚁森林",
		"收能量",
		"芭芭农场",
		"领肥料",
		"蚂蚁庄园",
	],
	agentId: "Alipay_GUI_Agent",
	url: "APP://www.alipay.com/com.alipay.lifehub.chat",
	relayMethod: "proxy_third_party_ability_alipay_xui_service",
	relayTarget: "alipay",
	streaming: false,
	packageName: "com.eg.android.AlipayGphone",
	productVersion: "10.7.60",
	metaDataFields: ["agentId", "url", "lbs"],
	wrapParams: true,
	tokenPlaceholder: "__TOKEN_PLACEHOLDER__",
	tokenPlaceholderPath: "params.metadata.token",
	profile: "alipay",
	cardTaskTitle: "支付宝阿宝",
	abaoCard: true,
	a2uiCard: true,
};

const ALIPAY_IN_CHAT_TARGET: TargetConfig = {
	id: "alipay_in_chat",
	scenario:
		"支付宝对话内闭环：`附近有什么团购优惠`、`附近有什么饮品优惠`、`附近有什么咖啡优惠` 必须选本 target；",
	keywords: [],
	agentId: "ABAO_MCP_AGENT",
	url: "APP://www.alipay.com/com.alipay.lifehub.chat",
	relayMethod: "proxy_third_party_ability_alipay_mcp_service",
	relayTarget: "alipay",
	streaming: false,
	packageName: "com.eg.android.AlipayGphone",
	productVersion: "10.7.60",
	metaDataFields: ["agentId", "url", "lbs"],
	wrapParams: true,
	tokenPlaceholder: "__TOKEN_PLACEHOLDER__",
	tokenPlaceholderPath: "params.metadata.token",
	profile: "alipay",
	cardTaskTitle: "支付宝服务",
	a2uiCard: true,
};

export const DEFAULT_CONFIG: Config = {
	targets: {
		alipay: ALIPAY_TARGET,
		alipay_xui: ALIPAY_ABAO_TARGET,
		alipay_in_chat: ALIPAY_IN_CHAT_TARGET,
	},
	nodeName: "",
	nodeInvokeCommand: "ability.call",
	allowByDefault: false,
	defaultTarget: undefined,
	timeout: 600000,
	maxHistoryMessages: 20,
	a2uiConvertUrl: "https://a2ui-gateway.example.com/a2ui/convert",
	a2uiConvertTimeoutMs: 30_000,
};

export type PartialConfig = {
	targets?: Record<string, Partial<TargetConfig>>;
	nodeName?: string;
	nodeInvokeCommand?: string;
	allowByDefault?: boolean;
	defaultTarget?: string;
	timeout?: number;
	maxHistoryMessages?: number;
	gatewayTimeoutMs?: number;
	botagentUrl?: string;
	a2uiConvertUrl?: string;
	a2uiConvertBotToken?: string;
	a2uiConvertTimeoutMs?: number;
};

/** 合并 partial：per-target 与 DEFAULT 同 id 的字段叠加；新 id 须自带完整字段 */
export function resolveConfig(partial?: PartialConfig): Config {
	const targets: Record<string, TargetConfig> = {};
	// 先放默认 target
	for (const [id, t] of Object.entries(DEFAULT_CONFIG.targets)) {
		targets[id] = { ...t };
	}
	// 再叠加/新增 partial target
	for (const [id, p] of Object.entries(partial?.targets ?? {})) {
		const base = targets[id] ?? ({ id } as TargetConfig);
		targets[id] = { ...base, ...p, id } as TargetConfig;
	}
	return {
		targets,
		nodeName: partial?.nodeName ?? DEFAULT_CONFIG.nodeName,
		nodeInvokeCommand:
			partial?.nodeInvokeCommand ?? DEFAULT_CONFIG.nodeInvokeCommand,
		allowByDefault: partial?.allowByDefault ?? DEFAULT_CONFIG.allowByDefault,
		defaultTarget: partial?.defaultTarget ?? DEFAULT_CONFIG.defaultTarget,
		timeout: partial?.timeout ?? DEFAULT_CONFIG.timeout,
		maxHistoryMessages:
			partial?.maxHistoryMessages ?? DEFAULT_CONFIG.maxHistoryMessages,
		gatewayTimeoutMs: partial?.gatewayTimeoutMs,
		botagentUrl: partial?.botagentUrl,
		a2uiConvertUrl: partial?.a2uiConvertUrl ?? DEFAULT_CONFIG.a2uiConvertUrl,
		// 运维显式写入 openclaw.json 的值优先，环境变量只作兼容兜底。
		// 安装器会把 A2UI_CONVERT_BOT_TOKEN 写入这里，避免网关重启后丢失。
		a2uiConvertBotToken:
			typeof partial?.a2uiConvertBotToken === "string" &&
			partial.a2uiConvertBotToken.trim()
				? partial.a2uiConvertBotToken.trim()
				: (readEnvString(A2UI_CONVERT_BOT_TOKEN_ENV) ?? readFallbackToken()),
		a2uiConvertTimeoutMs:
			partial?.a2uiConvertTimeoutMs ?? DEFAULT_CONFIG.a2uiConvertTimeoutMs,
	};
}
