// 传输层双通道：
//   - **adapter 宿主**（`globalThis.__pluginAdapterRuntime.host === "adapter"`）：
//     经 `api.runtime.nodes.invoke`（NodesProxy → botagent /v1/nodes/invoke）下发，不经
//     gateway `tools.invoke`，也不依赖 ability-cli。
//   - **openclaw 宿主**：经 **ability-cli exec 子进程** 下发（不经 `tools.invoke(name:"nodes")`）。
//   为什么 openclaw 不用 gateway nodes：经 host 网关 `tools.invoke` 会触发 `before_tool_call`
//   钩子，而 core 的 invokeGatewayTool 只 fire before、从不 fire after → tool-hooks-observer
//   只发 uplink、永无配对 downlink。ability-cli 是独立 CLI 子进程、不经 gateway 工具层。
//
//   命令形态（同 amap.md / android-ability-split-exec/executeAbilityCliCommand）：
//     ability-cli exec --tool-name <relayMethod> --params '<能力入参JSON>' \
//       --timeout <设备执行预算ms> --device-id <deviceId> [--trace-id <traceId>] --json
//   支付宝 relay 能力入参 = { target, payload(base64), timeout, app? }；
//   路由/追踪字段（device-id/trace-id）
//   走 CLI flag——后台 spawn 不经 before_exec_tool_call 注入钩子，故须显式拼入。
//
//   ✅ 真机已确认：ability-cli 对 proxy_third_party_ability_alipay_life_service 的成功返回
//   stdout 为 { success:true, content:"<字符串>" }，且 content 是设备侧 Java `Map.toString()`：
//     {code=0.0, data={<A2A JSON 明文>}, message=Success}
//   —— 非合法 JSON。extractToolLayerEnvelope 的字符串分支先试 JSON.parse，失败再走
//   parseJavaMapEnvelope 手解（抽 code/data/message）。若后续真机结构再变，
//   parseAbilityCliResponse 会打印完整 stdout，据此继续收敛。

import { spawn } from "node:child_process";
import { delimiter, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isAdapterHost } from "./adapter-runtime.js";
import {
	buildDirectAbilityNodesInvokeCall,
	buildRelayNodesInvokeCall,
	type DirectAbilityInvokeCtx,
	NodeCapabilityError,
	NodeOfflineError,
	type NodesInvokeRuntime,
	type NodesRuntimeLike,
	resolveNodeIdForInvoke,
} from "./nodes-invoke.js";
import {
	nodesInvokeRequestLog,
	nodesInvokeResponseLog,
} from "./nodes-invoke-log.js";

const DEFAULT_GATEWAY_TIMEOUT_MS = 60_000;
/** spawn 外层看门狗相对设备执行预算(timeout)的余量：给 ability-cli 首连/网关等待留缓冲。 */
const SPAWN_TIMEOUT_BUFFER_MS = 600_000;
/** 传输层自身失败（spawn 失败、非 JSON、错误信封）归一到此码，再映射到 unavailable */
export const TRANSPORT_ERR = 7001;

/** 目标设备不在线：没有可用的设备路由。 */
export const DEVICE_OFFLINE_ERR = 7002;

/** 命中节点但节点不支持目标 command。 */
export const DEVICE_CAPABILITY_ERR = 7003;

/** 工具层 Response（§4.0），脱去 node/CLI 通道外壳后 */
export interface RawResponse {
	code: number;
	/**
	 * The outer `code` returned by the atomic ability itself, before any
	 * transport-layer normalization. WeChat uses this to give the ability code
	 * precedence over an auxiliary `errorCode` field.
	 */
	atomicCode?: string | number;
	/** Optional symbolic device error code (for example WxNotInstalled). */
	errorCode?: string | number;
	/**
	 * code 的来源，用于区分业务码和传输归一码：
	 *   "appfunction" —— code 是设备端原子能力业务码。数字必须由调用链解释：
	 *                    支付宝 17002=未登录，微信 17002=微信版本过低。
	 *   "transport"   —— code 是插件归一的 TRANSPORT_ERR(7001)（ability-cli 失败/信封缺失）
	 */
	source?: "transport" | "appfunction";
	/** true 表示已经下发到目标节点，失败发生在设备执行/回执阶段。 */
	dispatched?: boolean;
	/** 诊断用成因，不外露给用户。 */
	likelyCause?: string;
	data?: unknown; // 支付宝解密后的A2A明文，或direct ability附带的结构化详情
	message?: string; // 设备文案；是否展示由具体调用链决定
	/** 仅调试：原始 ability-cli 输出概览，定位 7001 成因用（不外露给模型） */
	debug?: {
		ok: boolean;
		exitCode?: number | null;
		/** ability-cli 失败信封的完整 JSON 概览（截断） */
		errorFull?: string;
		/** 整个 stdout 概览（截断），用于核对 ability-cli 返回形状 */
		stdoutPreview?: string;
		/** stderr 概览 */
		stderrPreview?: string;
	};
}

/** ability-cli 子进程执行结果（只用到 stdout 与退出码） */
export interface AbilityCliExecResult {
	exitCode: number | null;
	stdout: string;
	stderr: string;
}

/** 命令执行器（默认 spawn `bash -lc`；测试可注入 stub） */
export type AbilityCliExecutor = (
	command: string,
	timeoutMs: number,
) => Promise<AbilityCliExecResult>;

export interface SendCtx {
	toolCallId?: string;
	sessionId?: string;
	sessionKey?: string;
	/** 设备执行预算（ms），传给 ability-cli --timeout */
	timeout: number;
	relayMethod: string;
	/** 工具层 Request 的渠道标识（= 当前 target id） */
	target: string;
	/** 端侧 AppFunction 形参 target，缺省回落云侧渠道标识。 */
	relayTarget?: string;
	/** 目标 App 包名（AgentCard packageName），工具层据此拉起 App */
	appPackageName?: string;
	/** 目标 App 最低版本（AgentCard productVersion），工具层做版本门槛 */
	appProductVersion?: string;
	/** 设备运行时 id，回落 deviceId 用于 --device-id 路由 */
	nodeId?: string;
	nodeName?: string;
	/** 第一跳注入的设备 id，用于 ability-cli --device-id 路由（后台 spawn 不经注入 hook，须显式带） */
	deviceId?: string;
	/** 第一跳注入的 traceId，用于 --trace-id */
	traceId?: string;
	/** 第一跳注入的 _stepclaw_（保留字段，ability-cli 路由不依赖，暂不下发） */
	stepclaw?: Record<string, unknown>;
	nodeInvokeCommand?: string;
	/** spawn 外层看门狗超时；缺省 = timeout + SPAWN_TIMEOUT_BUFFER_MS */
	gatewayTimeoutMs?: number;
	/** 命令执行器（测试注入 stub；生产走 defaultCliExecutor spawn） */
	cliExecutor?: AbilityCliExecutor;
	/** adapter 宿主：api.runtime.nodes（NodesProxy）；invoke 在 adapter 下必有 */
	nodes?: NodesRuntimeLike & { invoke?: NodesInvokeRuntime["invoke"] };
	/** 传输通道：auto=按宿主探测；nodes/ability-cli 强制指定（测试用） */
	transportMode?: "auto" | "nodes" | "ability-cli";
	/** node invoke 埋点回调：在真正 spawn / nodes.invoke 前后各上报一条 */
	logTelemetry?: (event: Record<string, unknown>) => void;
}

/**
 * Direct atomic-ability invocation context.
 *
 * This is intentionally separate from SendCtx: the WeChat ability accepts its
 * own declared input object and must not receive the Alipay relay envelope's
 * base64 A2A payload. For WeChat the declared object is
 * `{ target, payload, timeout }`.
 */
export interface DirectAbilitySendCtx
	extends Omit<
		DirectAbilityInvokeCtx,
		"abilityMethod" | "abilityParams" | "timeout"
	> {
	abilityMethod: string;
	abilityParams: Record<string, unknown>;
	timeout: number;
	sessionId?: string;
	sessionKey?: string;
	/** adapter host nodes runtime */
	nodes?: NodesRuntimeLike & { invoke?: NodesInvokeRuntime["invoke"] };
	/** force a transport in tests; auto selects adapter nodes vs ability-cli */
	transportMode?: "auto" | "nodes" | "ability-cli";
	/** spawn outer watchdog; defaults to timeout + 30s for launch abilities */
	gatewayTimeoutMs?: number;
	/** test seam; production uses the same executor as the relay path */
	cliExecutor?: AbilityCliExecutor;
	/** telemetry callback */
	logTelemetry?: (event: Record<string, unknown>) => void;
}

export type { NodesInvokeRuntime } from "./nodes-invoke.js";

function shouldUseNodesTransport(sctx: {
	transportMode?: "auto" | "nodes" | "ability-cli";
	nodes?: { invoke?: unknown };
}): boolean {
	if (sctx.transportMode === "nodes") return Boolean(sctx.nodes?.invoke);
	if (sctx.transportMode === "ability-cli") return false;
	return isAdapterHost() && typeof sctx.nodes?.invoke === "function";
}

function firstNonEmpty(...values: Array<string | undefined>): string {
	for (const v of values) {
		if (typeof v === "string" && v.trim()) return v.trim();
	}
	return "";
}

/** 把 ability-cli 所在目录（本地 .bin 兜底）并入 PATH；全局装于 /usr/local/bin 时 login shell 已含。 */
function withAbilityCliPath(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
	const moduleDir = dirname(fileURLToPath(import.meta.url));
	const localBins = [
		resolve(moduleDir, "../node_modules/.bin"),
		resolve(moduleDir, "../../node_modules/.bin"),
	];
	return {
		...env,
		PATH: [env.PATH ?? "", ...localBins].filter(Boolean).join(delimiter),
	};
}

/** 单引号包裹并转义，安全拼进 `bash -lc` 命令。 */
function shellSingleQuote(value: string): string {
	return `'${value.replace(/'/gu, `'\\''`)}'`;
}

/** 默认执行器：spawn `bash -lc <command>`，带看门狗超时（同 android-ability-split-exec 处置）。 */
const defaultCliExecutor: AbilityCliExecutor = (command, timeoutMs) =>
	new Promise<AbilityCliExecResult>((resolveExec, reject) => {
		const child = spawn("bash", ["-lc", command], {
			env: withAbilityCliPath(process.env),
		});
		const stdout: Buffer[] = [];
		const stderr: Buffer[] = [];
		const timer = setTimeout(() => {
			child.kill("SIGKILL");
		}, timeoutMs);
		child.stdout.on("data", (c: Buffer) => stdout.push(c));
		child.stderr.on("data", (c: Buffer) => stderr.push(c));
		child.on("error", (err) => {
			clearTimeout(timer);
			reject(err);
		});
		child.on("close", (exitCode) => {
			clearTimeout(timer);
			resolveExec({
				exitCode,
				stdout: Buffer.concat(stdout).toString("utf8"),
				stderr: Buffer.concat(stderr).toString("utf8"),
			});
		});
	});

/**
 * 构造 `ability-cli exec` 命令：能力入参 { target, payload(base64), timeout, app? } 进 --params；
 * 设备路由/追踪走 --device-id / --trace-id。
 */
export function buildAbilityCliCommand(payload: Buffer, sctx: SendCtx): string {
	const abilityParams: Record<string, unknown> = {
		target: sctx.relayTarget ?? sctx.target,
		// 端侧 appfunction 要求 payload 为「A2A JSON-RPC 字节流经 base64」的字符串。
		payload: payload.toString("base64"),
		timeout: sctx.timeout,
		...(sctx.appPackageName || sctx.appProductVersion
			? {
					app: {
						...(sctx.appPackageName
							? { packageName: sctx.appPackageName }
							: {}),
						...(sctx.appProductVersion
							? { productVersion: sctx.appProductVersion }
							: {}),
					},
				}
			: {}),
	};
	const parts = [
		"ability-cli exec",
		`--tool-name ${sctx.relayMethod}`,
		`--params ${shellSingleQuote(JSON.stringify(abilityParams))}`,
		`--timeout ${sctx.timeout}`,
	];
	const deviceId = firstNonEmpty(sctx.deviceId, sctx.nodeId);
	if (deviceId) parts.push(`--device-id ${shellSingleQuote(deviceId)}`);
	if (sctx.traceId?.trim()) {
		parts.push(`--trace-id ${shellSingleQuote(sctx.traceId.trim())}`);
	}
	parts.push("--json");
	return parts.join(" ");
}

/**
 * Construct the CLI command for a direct atomic ability.
 *
 * The `--params` value is exactly the ability input object. In particular,
 * WeChat receives `{target,payload,timeout}`, where `payload` is a JSON
 * string, rather than the Alipay relay's base64 A2A payload envelope.
 */
export function buildDirectAbilityCliCommand(
	sctx: Pick<
		DirectAbilitySendCtx,
		| "abilityMethod"
		| "abilityParams"
		| "timeout"
		| "deviceId"
		| "nodeId"
		| "traceId"
	>,
): string {
	const paramsJson = JSON.stringify(sctx.abilityParams ?? {});
	const parts = [
		"ability-cli exec",
		`--tool-name ${shellSingleQuote(sctx.abilityMethod.trim())}`,
		`--params ${shellSingleQuote(paramsJson)}`,
		`--timeout ${sctx.timeout}`,
	];
	const deviceId = firstNonEmpty(sctx.deviceId, sctx.nodeId);
	if (deviceId) parts.push(`--device-id ${shellSingleQuote(deviceId)}`);
	if (sctx.traceId?.trim()) {
		parts.push(`--trace-id ${shellSingleQuote(sctx.traceId.trim())}`);
	}
	parts.push("--json");
	return parts.join(" ");
}

/**
 * 从字符串抽平衡括号包裹的一段（{…} 或 […]），字符串感知（跳过 "…" 内的括号、认 \" 转义）。
 * from 起跳过前导空白定位起始括号；返回该段原文与其结束后的下标，未找到平衡段则 json=undefined。
 */
function sliceBalancedJson(
	s: string,
	from: number,
): { end: number; json?: string } {
	let i = from;
	while (i < s.length && /\s/u.test(s[i] ?? "")) i++;
	const open = s[i];
	const close = open === "{" ? "}" : open === "[" ? "]" : "";
	if (!close) return { end: from };
	const start = i;
	let depth = 0;
	let inStr = false;
	let esc = false;
	for (; i < s.length; i++) {
		const c = s[i];
		if (inStr) {
			if (esc) esc = false;
			else if (c === "\\") esc = true;
			else if (c === '"') inStr = false;
			continue;
		}
		if (c === '"') inStr = true;
		else if (c === open) depth++;
		else if (c === close) {
			depth--;
			if (depth === 0) return { end: i + 1, json: s.slice(start, i + 1) };
		}
	}
	return { end: s.length };
}

/**
 * 解析设备侧把工具层信封序列化成的 Java `Map.toString()` 形状：
 *   `{code=0.0, data={<A2A JSON 明文>}, message=Success}`
 * 这不是合法 JSON（`=` 分隔、key/值裸串），故 JSON.parse 会失败。抽 code（0.0→0）、
 * 平衡括号切出 data 段（其值仍是合法 JSON，含带转义引号的嵌套串）、末尾 message。
 * data 解析成对象交给下游 collectFrames；解析失败保留原串（rawToText 亦可消费）。
 */
function parseJavaMapEnvelope(
	s: string,
): { code: number; data?: unknown; message?: string } | undefined {
	const head = /^\{\s*code\s*=\s*(-?\d+(?:\.\d+)?)\s*,\s*data\s*=/u.exec(s);
	if (!head) return undefined;
	const code = Math.trunc(Number(head[1]));
	if (!Number.isFinite(code)) return undefined;
	const { end, json } = sliceBalancedJson(s, head[0].length);
	if (json === undefined) return undefined;
	let data: unknown = json;
	try {
		data = JSON.parse(json);
	} catch {
		// 保留原串
	}
	const msg = /^\s*,\s*message\s*=\s*(.*?)\s*\}?\s*$/u.exec(s.slice(end));
	return { code, data, message: msg?.[1] || undefined };
}

/** Parse the smaller Java Map.toString() shape used by direct abilities:
 * `{code=0.0, message=Success}` (no `data` member).
 */
function parseJavaCodeMessageEnvelope(
	s: string,
): { code: number; message?: string } | undefined {
	const match =
		/^\{\s*code\s*=\s*(-?\d+(?:\.\d+)?)\s*,\s*message\s*=\s*(.*?)\s*\}\s*$/u.exec(
			s,
		);
	if (!match) return undefined;
	const code = Math.trunc(Number(match[1]));
	if (!Number.isFinite(code)) return undefined;
	return { code, message: match[2] || undefined };
}

function symbolicErrorCode(value: unknown): string | number | undefined {
	if (typeof value === "number" && Number.isFinite(value))
		return Math.trunc(value);
	if (typeof value === "string" && value.trim()) return value.trim();
	return undefined;
}

function normalizedCodeValue(value: unknown): string | number | undefined {
	if (typeof value === "number" && Number.isFinite(value)) {
		return Math.trunc(value);
	}
	if (typeof value !== "string" || !value.trim()) return undefined;
	const trimmed = value.trim();
	if (/^-?\d+(?:\.\d+)?$/u.test(trimmed) && Number.isFinite(Number(trimmed))) {
		return Math.trunc(Number(trimmed));
	}
	return trimmed;
}

/** Extract an original error code from a thrown transport/host error, if one exists. */
function thrownErrorCode(value: unknown): string | number | undefined {
	if (!value || typeof value !== "object") return undefined;
	const record = value as Record<string, unknown>;
	return symbolicErrorCode(
		record.errorCode ?? record.error_code ?? record.code,
	);
}

function numericCommonAbilityBusinessCode(value: unknown): number | undefined {
	const normalized = symbolicErrorCode(value);
	const numeric =
		typeof normalized === "number"
			? normalized
			: typeof normalized === "string" && /^-?\d+(?:\.\d+)?$/u.test(normalized)
				? Math.trunc(Number(normalized))
				: undefined;
	return numeric !== undefined && numeric >= 10_000 && numeric < 19_000
		? numeric
		: undefined;
}

function numericPerfBinderAckCode(value: unknown): number | undefined {
	const normalized = symbolicErrorCode(value);
	const numeric =
		typeof normalized === "number"
			? normalized
			: typeof normalized === "string" &&
					/^-?\d+(?:\.\d+)?$/u.test(normalized)
				? Math.trunc(Number(normalized))
				: undefined;
	return numeric !== undefined &&
		Number.isFinite(numeric) &&
		Number.isInteger(numeric) &&
		numeric >= -7 &&
		numeric <= -1
		? numeric
		: undefined;
}

type WechatAppRequirementCode = 17001 | 17002;

function symbolicWechatAppRequirementCode(
	value: unknown,
): WechatAppRequirementCode | undefined {
	if (typeof value !== "string") return undefined;
	switch (value.trim().toLowerCase()) {
		case "wxnotinstalled":
			return 17001;
		case "wxversiontoolow":
			return 17002;
		default:
			return undefined;
	}
}

function asWechatAppRequirementCode(
	code: number | undefined,
): WechatAppRequirementCode | undefined {
	return code === 17001 || code === 17002 ? code : undefined;
}

function wechatAppRequirementMessage(code: WechatAppRequirementCode): string {
	return code === 17002 ? "微信版本过低" : "微信未安装";
}

function parseJavaWechatSdkErrorEnvelope(
	s: string,
): {
	code: number;
	atomicCode?: string | number;
	errorCode: string | number;
	message?: string;
} | undefined {
	const codeMatch =
		/(?:^|[,{]\s*)(code|errorCode|error_code)\s*=\s*(-?\d+(?:\.\d+)?|[A-Za-z][A-Za-z0-9_]*)\b/u.exec(
			s,
		);
	if (!/^\{/u.test(s) || !codeMatch) return undefined;
	const field = codeMatch[1];
	const token = codeMatch[2];
	const numericCode =
		/^-?\d+(?:\.\d+)?$/u.test(token) && Number.isFinite(Number(token))
			? Math.trunc(Number(token))
			: undefined;
	// Keep the established numeric `code=...` Java envelope parsers in charge;
	// this helper is needed for symbolic codes and the separate `errorCode=...`
	// field only.
	if (field === "code" && numericCode !== undefined) return undefined;
	const errorCode: string | number = numericCode ?? token;
	const code =
		symbolicWechatAppRequirementCode(errorCode) ??
		numericCode ??
		TRANSPORT_ERR;
	const messageMatch = /(?:message|msg)\s*=\s*([^,}]+)/iu.exec(s);
	const appRequirementCode = asWechatAppRequirementCode(code);
	return {
		code,
		...(field === "code" ? { atomicCode: errorCode } : {}),
		errorCode,
		message:
			messageMatch?.[1]?.trim() ||
			(appRequirementCode !== undefined
				? wechatAppRequirementMessage(appRequirementCode)
				: undefined),
	};
}

/**
 * 从 ability-cli / nodes.invoke 成功返回里抽工具层信封 {code,data,message}，兼容多种形状：
 *  ① 扁平：{code,data,message}
 *  ② 真实设备嵌套：details.payload.content.{code,data?}
 *  ③ AppFunctions：{content:"Success", structuredContent:<A2A 明文>}
 *  ④ payload.ok===true → code:0
 *  ⑤ 传入是 JSON 字符串 → 解析后再按上面判定
 *  ⑥ 传入是 Java Map.toString()：{code=…, data=<json>, message=…} → 手解
 */
function extractToolLayerEnvelope(out: unknown): RawResponse | undefined {
	if (typeof out === "string") {
		const trimmed = out.trim();
		if (!trimmed) return undefined;
		try {
			return extractToolLayerEnvelope(JSON.parse(trimmed));
		} catch {
			// 非 JSON：兜底认 Java Map.toString() 形状（真机 alipay_life_service 实测形态）
			const jm = parseJavaMapEnvelope(trimmed);
			if (jm) {
				return {
					code: jm.code,
					atomicCode: jm.code,
					data: jm.data,
					message: jm.message,
				};
			}
			const wxSdkError = parseJavaWechatSdkErrorEnvelope(trimmed);
			if (wxSdkError) return wxSdkError;
			const simple = parseJavaCodeMessageEnvelope(trimmed);
			if (simple) {
				return { ...simple, atomicCode: simple.code };
			}
			return undefined;
		}
	}
	if (!out || typeof out !== "object") return undefined;
	const o = out as Record<string, unknown>;

	// ① 扁平形
	const nestedError =
		o.error && typeof o.error === "object" && !Array.isArray(o.error)
			? (o.error as Record<string, unknown>)
			: undefined;
	const explicitErrorCode = symbolicErrorCode(
		o.errorCode ?? o.error_code ?? nestedError?.code,
	);
	const explicitBusinessCode =
		numericCommonAbilityBusinessCode(explicitErrorCode);
	const numericCode =
		typeof o.code === "number"
			? o.code
			: typeof o.code === "string" && /^-?\d+(?:\.\d+)?$/u.test(o.code.trim())
				? Number(o.code)
				: undefined;
	const symbolicCode =
		typeof o.code === "string" && !/^-?\d+(?:\.\d+)?$/u.test(o.code.trim())
			? o.code.trim()
			: undefined;
	const mappedBusinessCode =
		symbolicWechatAppRequirementCode(o.code) ??
		(numericCode === undefined && symbolicCode === undefined
			? symbolicWechatAppRequirementCode(explicitErrorCode)
			: undefined);
	if (mappedBusinessCode !== undefined) {
		const appRequirementCode = asWechatAppRequirementCode(mappedBusinessCode);
		return {
			code: mappedBusinessCode,
			...(normalizedCodeValue(o.code) !== undefined
				? { atomicCode: normalizedCodeValue(o.code) }
				: {}),
			errorCode: symbolicErrorCode(o.code) ?? explicitErrorCode,
			data: o.data,
			message:
				typeof o.message === "string"
					? o.message
					: appRequirementCode !== undefined
						? wechatAppRequirementMessage(appRequirementCode)
						: undefined,
		};
	}
	if (numericCode === undefined && explicitBusinessCode !== undefined) {
		return {
			code: explicitBusinessCode,
			errorCode: explicitErrorCode,
			data: o.data,
			message:
				typeof o.message === "string"
					? o.message
					: typeof nestedError?.message === "string"
						? nestedError.message
						: undefined,
		};
	}
	if (
		numericCode === undefined &&
		(symbolicCode !== undefined || typeof explicitErrorCode === "string")
	) {
		return {
			code: TRANSPORT_ERR,
			...(symbolicCode !== undefined ? { atomicCode: symbolicCode } : {}),
			errorCode: symbolicCode ?? explicitErrorCode,
			data: o.data,
			message:
				typeof o.message === "string"
					? o.message
					: typeof nestedError?.message === "string"
						? nestedError.message
						: undefined,
		};
	}
	// An atomic ability may expose an otherwise-unregistered numeric code via
	// `errorCode` while omitting the outer `code`.  Keep that value available to
	// the WeChat direct-ability caller; it must not be replaced by 7001.
	if (numericCode === undefined && explicitErrorCode !== undefined) {
		return {
			code: TRANSPORT_ERR,
			errorCode: explicitErrorCode,
			data: o.data,
			message:
				typeof o.message === "string"
					? o.message
					: typeof nestedError?.message === "string"
						? nestedError.message
						: undefined,
		};
	}
	if (numericCode !== undefined && Number.isFinite(numericCode)) {
		return {
			code: Math.trunc(numericCode),
			atomicCode: Math.trunc(numericCode),
			...(typeof explicitErrorCode === "string"
				? { errorCode: explicitErrorCode }
				: {}),
			data: o.data,
			message: typeof o.message === "string" ? o.message : undefined,
		};
	}

	// ② 真实设备嵌套形：details.payload.content
	const details = (o.details ?? o) as Record<string, unknown>;
	const payload = (details.payload ?? o.payload) as
		| Record<string, unknown>
		| undefined;
	const content = payload?.content as Record<string, unknown> | undefined;
	const nestedCode = symbolicErrorCode(content?.code);
	const normalizedNestedCode = normalizedCodeValue(content?.code);
	const nestedErrorCode = symbolicErrorCode(content?.errorCode);
	const nestedMappedBusinessCode =
		symbolicWechatAppRequirementCode(nestedCode) ??
		(nestedCode === undefined
			? symbolicWechatAppRequirementCode(nestedErrorCode)
			: undefined);
	const nestedSymbolicErrorCode =
		typeof nestedCode === "string" && !/^-?\d+(?:\.\d+)?$/u.test(nestedCode)
			? nestedCode
			: typeof nestedErrorCode === "string" &&
					!/^-?\d+(?:\.\d+)?$/u.test(nestedErrorCode)
				? nestedErrorCode
				: undefined;
	const nestedNumericErrorCode =
		typeof nestedErrorCode === "number"
			? nestedErrorCode
			: typeof nestedErrorCode === "string" &&
					/^-?\d+(?:\.\d+)?$/u.test(nestedErrorCode.trim())
				? Number(nestedErrorCode)
				: undefined;
	const nestedRawErrorCode = nestedCode ?? nestedErrorCode;
	if (
		content &&
		((typeof nestedCode === "number" && Number.isFinite(nestedCode)) ||
			nestedMappedBusinessCode !== undefined ||
			nestedSymbolicErrorCode !== undefined ||
			(nestedNumericErrorCode !== undefined &&
				Number.isFinite(nestedNumericErrorCode)))
	) {
		const nestedAppRequirementCode = asWechatAppRequirementCode(
			nestedMappedBusinessCode,
		);
		const data =
			content.data ?? details.payloadJSON ?? o.payloadJSON ?? undefined;
		return {
			code:
				nestedMappedBusinessCode ??
				(typeof normalizedNestedCode === "number"
					? normalizedNestedCode
					: nestedNumericErrorCode !== undefined &&
							Number.isFinite(nestedNumericErrorCode)
						? Math.trunc(nestedNumericErrorCode)
						: TRANSPORT_ERR),
			...(normalizedNestedCode !== undefined
				? { atomicCode: normalizedNestedCode }
				: {}),
			...(nestedRawErrorCode !== undefined
				? { errorCode: nestedRawErrorCode }
				: {}),
			data,
			message:
				typeof content.message === "string"
					? content.message
					: nestedAppRequirementCode !== undefined
						? wechatAppRequirementMessage(nestedAppRequirementCode)
						: undefined,
		};
	}

	// ③ 新版 AppFunctions 返回：不再带 {code,data,message}，
	// A2A 明文改放在 structuredContent（可能是对象，也可能是 JSON 字符串）。
	// 旧格式分支保持在前，继续按原逻辑解析。
	const contentObj =
		o.content && typeof o.content === "object" && !Array.isArray(o.content)
			? (o.content as Record<string, unknown>)
			: undefined;
	const structuredContent =
		o.structuredContent ?? contentObj?.structuredContent;
	if (structuredContent !== undefined && structuredContent !== null) {
		const codeRaw = o.errorCode ?? contentObj?.errorCode;
		const messageRaw =
			typeof o.content === "string" ? o.content : contentObj?.content;
		const normalizedErrorCode = symbolicErrorCode(codeRaw);
		const mappedBusinessCode =
			symbolicWechatAppRequirementCode(normalizedErrorCode);
		const numericCodeRaw =
			typeof codeRaw === "number"
				? codeRaw
				: typeof codeRaw === "string" &&
						/^-?\d+(?:\.\d+)?$/u.test(codeRaw.trim())
					? Number(codeRaw)
					: undefined;
		return {
			code:
				mappedBusinessCode ??
				numericCodeRaw ??
				(typeof normalizedErrorCode === "string" ? TRANSPORT_ERR : 0),
			...(typeof normalizedErrorCode === "string"
				? { errorCode: normalizedErrorCode }
				: {}),
			data: structuredContent,
			message: typeof messageRaw === "string" ? messageRaw : "Success",
		};
	}

	// ④ payload.ok===true 即设备侧执行成功，归一为 code:0
	if (payload && payload.ok === true) {
		return {
			code: 0,
			data: details.payloadJSON ?? o.payloadJSON ?? undefined,
			message: "Success",
		};
	}

	return undefined;
}

/** 把 ability-cli 执行结果归一为工具层 Response{code,data,message} */
export function parseAbilityCliResponse(
	result: AbilityCliExecResult,
): RawResponse {
	const stdout = result.stdout ?? "";
	let parsed: unknown;
	try {
		parsed = JSON.parse(stdout.trim());
	} catch {
		// 非 JSON（被 kill 的空输出 / 非结构化报错）→ 传输失败
		return {
			code: TRANSPORT_ERR,
			source: "transport",
			message: "ability-cli output not JSON",
			debug: {
				ok: false,
				exitCode: result.exitCode,
				stdoutPreview: previewUnknown(stdout, 4000),
				stderrPreview: previewUnknown(result.stderr, 2000),
			},
		};
	}
	const obj =
		parsed && typeof parsed === "object" && !Array.isArray(parsed)
			? (parsed as Record<string, unknown>)
			: undefined;

	// ability-cli 失败信封：{error:{code,message}}（如 Request timeout） / {success:false}
	if (obj && (obj.error !== undefined || obj.success === false)) {
		const err = obj.error as { message?: string } | undefined;
		const errorCode = symbolicErrorCode(
			(err as { code?: unknown } | undefined)?.code ??
				obj.errorCode ??
				obj.error_code,
		);
		const mappedBusinessCode = symbolicWechatAppRequirementCode(errorCode);
		const numericBusinessCode = numericCommonAbilityBusinessCode(errorCode);
		const businessCode =
			mappedBusinessCode ??
			numericBusinessCode ??
			numericPerfBinderAckCode(errorCode);
		if (businessCode !== undefined) {
			const appRequirementCode = asWechatAppRequirementCode(businessCode);
			return {
				code: businessCode,
				atomicCode: errorCode,
				errorCode,
				source: "appfunction",
				message:
					err?.message ??
					(appRequirementCode !== undefined
						? wechatAppRequirementMessage(appRequirementCode)
						: undefined),
				debug: {
					ok: false,
					exitCode: result.exitCode,
					errorFull: previewUnknown(obj.error ?? obj, 4000),
					stdoutPreview: previewUnknown(stdout, 4000),
				},
			};
		}
		if (
			typeof errorCode === "string" &&
			!/^-?\d+(?:\.\d+)?$/u.test(errorCode)
		) {
			return {
				code: TRANSPORT_ERR,
				atomicCode: errorCode,
				errorCode,
				source: "appfunction",
				message: err?.message,
				debug: {
					ok: false,
					exitCode: result.exitCode,
					errorFull: previewUnknown(obj.error ?? obj, 4000),
					stdoutPreview: previewUnknown(stdout, 4000),
				},
			};
		}
		return {
			code: TRANSPORT_ERR,
			...(errorCode !== undefined ? { atomicCode: errorCode } : {}),
			...(errorCode !== undefined ? { errorCode } : {}),
			source: "transport",
			message: err?.message ?? "ability-cli returned failure",
			debug: {
				ok: false,
				exitCode: result.exitCode,
				errorFull: previewUnknown(obj.error ?? obj, 4000),
				stdoutPreview: previewUnknown(stdout, 4000),
			},
		};
	}

	// 成功信封：{success:true, content:<设备返回体>}。content 复用 extractToolLayerEnvelope 解析。
	const content = obj && "content" in obj ? obj.content : parsed;
	const env = extractToolLayerEnvelope(content);
	if (env) return { ...env, source: "appfunction" };

	// content 结构未知（待真机确认）→ 归入信封缺失，带完整 stdout 概览便于收敛解析。
	return {
		code: TRANSPORT_ERR,
		source: "transport",
		message: "tool-layer envelope missing (ability-cli content shape unknown)",
		debug: {
			ok: true,
			exitCode: result.exitCode,
			stdoutPreview: previewUnknown(stdout, 4000),
		},
	};
}

/** 把任意值转成可读、截断的 JSON 概览（仅调试日志用） */
function previewUnknown(v: unknown, max = 800): string {
	let s: string;
	try {
		s = typeof v === "string" ? v : JSON.stringify(v);
	} catch {
		s = String(v);
	}
	s = s ?? "undefined";
	return s.length > max ? `${s.slice(0, max)}…(${s.length})` : s;
}

export const isOk = (raw: RawResponse): boolean => raw.code === 0;
export const errCode = (raw: RawResponse): number => raw.code;

/** 解包 ability-cli / nodes.invoke 常见外壳：{ success|ok, content } → content */
function unwrapToolLayerPayload(output: unknown): unknown {
	if (!output || typeof output !== "object" || Array.isArray(output))
		return output;
	const o = output as Record<string, unknown>;
	if ("content" in o) return o.content;
	return output;
}

/** 把 nodes.invoke 返回值归一为工具层 Response{code,data,message} */
export function unwrapNodesInvokeOutput(output: unknown): RawResponse {
	if (output && typeof output === "object" && !Array.isArray(output)) {
		const o = output as Record<string, unknown>;
		// botagent /v1/nodes/invoke 失败 payload：{ ok:false, error:{ code, message } }
		if (o.ok === false && o.error !== undefined) {
			const err = o.error as
				| { code?: string | number; message?: string }
				| undefined;
			const codeRaw = err?.code;
			const mappedBusinessCode = symbolicWechatAppRequirementCode(codeRaw);
			if (mappedBusinessCode !== undefined) {
				const appRequirementCode =
					asWechatAppRequirementCode(mappedBusinessCode);
				return {
					code: mappedBusinessCode,
					atomicCode: codeRaw,
					errorCode: codeRaw,
					source: "appfunction",
					message:
						err?.message ??
						(appRequirementCode !== undefined
							? wechatAppRequirementMessage(appRequirementCode)
							: undefined),
					debug: {
						ok: false,
						errorFull: previewUnknown(o.error ?? o, 4000),
						stdoutPreview: previewUnknown(output, 4000),
					},
				};
			}
			const codeNum =
				typeof codeRaw === "number"
					? codeRaw
					: (() => {
							const parsed =
								typeof codeRaw === "string" &&
								/^-?\d+(?:\.\d+)?$/u.test(codeRaw.trim())
									? Number(codeRaw)
									: undefined;
							return parsed !== undefined &&
								(parsed >= 0 || numericPerfBinderAckCode(parsed) !== undefined)
								? parsed
								: TRANSPORT_ERR;
						})();
			return {
				code: codeNum === 0 ? TRANSPORT_ERR : codeNum,
				...(codeRaw !== undefined ? { atomicCode: codeRaw } : {}),
				...(codeRaw !== undefined ? { errorCode: codeRaw } : {}),
				source: "appfunction",
				message: err?.message ?? "node invoke failed",
				debug: {
					ok: false,
					errorFull: previewUnknown(o.error ?? o, 4000),
					stdoutPreview: previewUnknown(output, 4000),
				},
			};
		}
		const inner = unwrapToolLayerPayload(output);
		// 先保留旧实现的 content 优先级，再回退检查外层 structuredContent。
		// 新格式的 structuredContent 通常就在 content 内；顶层变体由第二个分支兜底。
		const env =
			extractToolLayerEnvelope(inner) ?? extractToolLayerEnvelope(output);
		if (env) return { ...env, source: "appfunction" };
		// 无返回体的 void success（如 ailauncher_load_tripartite_common_card 卡片渲染）
		if (o.ok === true || o.success === true) {
			return {
				code: 0,
				data: inner === output ? undefined : inner,
				message: "Success",
				source: "appfunction",
			};
		}
	}
	const env = extractToolLayerEnvelope(output);
	if (env) return { ...env, source: "appfunction" };
	return {
		code: TRANSPORT_ERR,
		source: "transport",
		message: "tool-layer envelope missing (nodes.invoke output shape unknown)",
		debug: {
			ok: true,
			stdoutPreview: previewUnknown(output, 4000),
		},
	};
}

/**
 * 已下发但失败时的成因标注。网关路由错误（node 不在注册表 / UNAVAILABLE）不是设备执行
 * 失败 —— 早期一律标 device_exec_error，把排障引向端侧，2026-08-28 事故即被此误导。
 */
function likelyCauseForDispatched(raw: RawResponse, nodeId: string): string {
	if (!nodeId) return "no_node";
	const message = raw.message ?? "";
	if (/no invoke target node|node unavailable|UNAVAILABLE/iu.test(message)) {
		return "node_unavailable";
	}
	return "device_exec_error";
}

async function invokeToolLayerViaNodes(
	payload: Buffer,
	sctx: SendCtx,
): Promise<RawResponse> {
	const nodes = sctx.nodes as NodesInvokeRuntime | undefined;
	const log = sctx.logTelemetry ?? (() => {});
	if (!nodes?.invoke) {
		return {
			code: TRANSPORT_ERR,
			source: "transport",
			message: "nodes runtime unavailable in adapter host",
		};
	}
	const startedAt = Date.now();
	let nodeId = "";
	let call: ReturnType<typeof buildRelayNodesInvokeCall> | undefined;
	try {
		nodeId = await resolveNodeIdForInvoke(nodes, sctx);
		call = buildRelayNodesInvokeCall(payload, sctx, nodeId);
		log({
			stage: "node-invoke",
			channel: "adapter-nodes-proxy",
			target: sctx.target,
			relayMethod: sctx.relayMethod,
			nodeName: sctx.nodeName,
			deviceId: sctx.deviceId ?? "(none)",
			payloadBytes: payload.length,
			toolCallId: sctx.toolCallId,
			sessionKey: sctx.sessionKey,
			...nodesInvokeRequestLog(call),
		});
		const output = await nodes.invoke(call);
		const raw = unwrapNodesInvokeOutput(output);
		if (!isOk(raw)) {
			raw.dispatched = true;
			raw.likelyCause = likelyCauseForDispatched(raw, nodeId);
		}
		const ms = Date.now() - startedAt;
		log({
			stage: "node-invoke",
			channel: "adapter-nodes-proxy",
			target: sctx.target,
			nodeId,
			toolCallId: sctx.toolCallId,
			sessionKey: sctx.sessionKey,
			...nodesInvokeResponseLog(
				output,
				raw,
				ms,
				isOk(raw)
					? {}
					: {
							nodeEmpty: !nodeId,
							dispatched: raw.dispatched,
							likelyCause: raw.likelyCause,
						},
			),
		});
		return raw;
	} catch (e) {
		// 解析阶段的离线/能力不符是「没下发」，与真正下发后失败区分开，用户文案也不同。
		const offline = e instanceof NodeOfflineError;
		const capability = e instanceof NodeCapabilityError;
		const originalErrorCode = thrownErrorCode(e);
		const raw: RawResponse = {
			code: capability
				? DEVICE_CAPABILITY_ERR
				: offline
					? DEVICE_OFFLINE_ERR
					: TRANSPORT_ERR,
			...(originalErrorCode !== undefined
				? { errorCode: originalErrorCode }
				: {}),
			source: "transport",
			message:
				offline || capability
					? (e as Error).message
					: `nodes.invoke failed: ${String(e)}`,
		};
		log({
			stage: "node-invoke",
			phase: "response",
			channel: "adapter-nodes-proxy",
			target: sctx.target,
			nodeId: nodeId || "(none)",
			code: raw.code,
			ok: false,
			ms: Date.now() - startedAt,
			message: raw.message,
			dispatched: false,
			likelyCause: offline
				? "node_offline"
				: capability
					? "node_capability_missing"
					: "transport_error",
		});
		return raw;
	}
}

/** 经 ability-cli exec 把工具层 Request 发出，返回归一后的工具层 Response */
async function invokeToolLayerViaAbilityCli(
	payload: Buffer,
	sctx: SendCtx,
): Promise<RawResponse> {
	const exec = sctx.cliExecutor ?? defaultCliExecutor;
	const log = sctx.logTelemetry ?? (() => {});
	const command = buildAbilityCliCommand(payload, sctx);
	const watchdogMs =
		sctx.gatewayTimeoutMs ?? sctx.timeout + SPAWN_TIMEOUT_BUFFER_MS;
	const deviceId = firstNonEmpty(sctx.deviceId, sctx.nodeId);
	log({
		stage: "ability-cli",
		phase: "request",
		target: sctx.target,
		relayMethod: sctx.relayMethod,
		toolName: sctx.relayMethod,
		deviceId: deviceId || "(none)",
		nodeName: sctx.nodeName,
		appPackageName: sctx.appPackageName,
		appProductVersion: sctx.appProductVersion,
		invokeTimeoutMs: sctx.timeout,
		watchdogMs,
		payloadBytes: payload.length,
		// 完整命令明文（token 为占位符，不泄露凭证），便于核对构造是否正确。
		commandPreview: `${command.slice(0, 4000)}${command.length > 4000 ? "…" : ""}`,
		toolCallId: sctx.toolCallId,
		sessionKey: sctx.sessionKey,
	});
	const startedAt = Date.now();
	let result: AbilityCliExecResult;
	try {
		result = await exec(command, watchdogMs);
	} catch (e) {
		const originalErrorCode = thrownErrorCode(e);
		const raw: RawResponse = {
			code: TRANSPORT_ERR,
			...(originalErrorCode !== undefined
				? { errorCode: originalErrorCode }
				: {}),
			source: "transport",
			message: `ability-cli spawn failed: ${String(e)}`,
			debug: { ok: false, exitCode: null },
		};
		log({
			stage: "ability-cli",
			phase: "response",
			target: sctx.target,
			code: raw.code,
			ok: false,
			ms: Date.now() - startedAt,
			message: raw.message,
			deviceEmpty: !deviceId,
			likelyCause: "spawn_error",
		});
		return raw;
	}
	const raw = parseAbilityCliResponse(result);
	const ms = Date.now() - startedAt;
	log({
		stage: "ability-cli",
		phase: "response",
		target: sctx.target,
		code: raw.code,
		ok: isOk(raw),
		ms,
		exitCode: result.exitCode,
		...(isOk(raw)
			? { dataPreview: previewUnknown(raw.data) }
			: {
					message: raw.message,
					debug: raw.debug,
					deviceEmpty: !deviceId,
					likelyCause: !deviceId ? "no_device" : "device_exec_error",
				}),
	});
	return raw;
}

/** 按宿主选择通道，把工具层 Request 发出，返回归一后的工具层 Response */
export async function invokeToolLayer(
	payload: Buffer,
	sctx: SendCtx,
): Promise<RawResponse> {
	if (shouldUseNodesTransport(sctx)) {
		return invokeToolLayerViaNodes(payload, sctx);
	}
	return invokeToolLayerViaAbilityCli(payload, sctx);
}

/** Direct ability invocation through the adapter NodesProxy path. */
async function invokeDirectAbilityViaNodes(
	sctx: DirectAbilitySendCtx,
): Promise<RawResponse> {
	const nodes = sctx.nodes as NodesInvokeRuntime | undefined;
	const log = sctx.logTelemetry ?? (() => {});
	if (!nodes?.invoke) {
		return {
			code: TRANSPORT_ERR,
			source: "transport",
			message: "nodes runtime unavailable in adapter host",
		};
	}

	const startedAt = Date.now();
	let nodeId = "";
	try {
		nodeId = await resolveNodeIdForInvoke(nodes, sctx);
		const call = buildDirectAbilityNodesInvokeCall(
			{
				abilityMethod: sctx.abilityMethod,
				abilityParams: sctx.abilityParams,
				timeout: sctx.timeout,
				nodeInvokeCommand: sctx.nodeInvokeCommand,
				nodeId: sctx.nodeId,
				nodeName: sctx.nodeName,
				deviceId: sctx.deviceId,
				traceId: sctx.traceId,
				toolCallId: sctx.toolCallId,
				stepclaw: sctx.stepclaw,
			},
			nodeId,
		);
		log({
			stage: "wechat-ability-node-invoke",
			phase: "request",
			channel: "adapter-nodes-proxy",
			abilityMethod: sctx.abilityMethod,
			nodeId,
			deviceId: sctx.deviceId ?? "(none)",
			toolCallId: sctx.toolCallId,
			sessionKey: sctx.sessionKey,
			timeout: sctx.timeout,
			taskPreview:
				typeof sctx.abilityParams.task === "string"
					? sctx.abilityParams.task.slice(0, 120)
					: undefined,
			call,
		});
		const output = await nodes.invoke(call);
		const raw = unwrapNodesInvokeOutput(output);
		if (!isOk(raw)) {
			raw.dispatched = true;
			raw.likelyCause = likelyCauseForDispatched(raw, nodeId);
		}
		log({
			stage: "wechat-ability-node-invoke",
			phase: "response",
			channel: "adapter-nodes-proxy",
			abilityMethod: sctx.abilityMethod,
			nodeId,
			toolCallId: sctx.toolCallId,
			sessionKey: sctx.sessionKey,
			code: raw.code,
			atomicCode: raw.atomicCode,
			errorCode: raw.errorCode,
			source: raw.source,
			ok: isOk(raw),
			ms: Date.now() - startedAt,
			message: raw.message,
			debug: raw.debug,
			dispatched: raw.dispatched,
			likelyCause: raw.likelyCause,
		});
		return raw;
	} catch (e) {
		const offline = e instanceof NodeOfflineError;
		const capability = e instanceof NodeCapabilityError;
		const originalErrorCode = thrownErrorCode(e);
		const raw: RawResponse = {
			code: capability
				? DEVICE_CAPABILITY_ERR
				: offline
					? DEVICE_OFFLINE_ERR
					: TRANSPORT_ERR,
			...(originalErrorCode !== undefined
				? { errorCode: originalErrorCode }
				: {}),
			source: "transport",
			message:
				offline || capability
					? (e as Error).message
					: `nodes.invoke failed: ${String(e)}`,
		};
		log({
			stage: "wechat-ability-node-invoke",
			phase: "response",
			channel: "adapter-nodes-proxy",
			abilityMethod: sctx.abilityMethod,
			nodeId: nodeId || "(none)",
			code: raw.code,
			ok: false,
			ms: Date.now() - startedAt,
			message: raw.message,
			dispatched: false,
			likelyCause: offline
				? "node_offline"
				: capability
					? "node_capability_missing"
					: "transport_error",
		});
		return raw;
	}
}

/** Direct ability invocation through the openclaw-host ability-cli path. */
async function invokeDirectAbilityViaAbilityCli(
	sctx: DirectAbilitySendCtx,
): Promise<RawResponse> {
	const exec = sctx.cliExecutor ?? defaultCliExecutor;
	const log = sctx.logTelemetry ?? (() => {});
	const command = buildDirectAbilityCliCommand(sctx);
	const watchdogMs = sctx.gatewayTimeoutMs ?? sctx.timeout + 30_000;
	const deviceId = firstNonEmpty(sctx.deviceId, sctx.nodeId);
	log({
		stage: "wechat-ability-cli",
		phase: "request",
		abilityMethod: sctx.abilityMethod,
		deviceId: deviceId || "(none)",
		nodeName: sctx.nodeName,
		invokeTimeoutMs: sctx.timeout,
		watchdogMs,
		taskPreview:
			typeof sctx.abilityParams.task === "string"
				? sctx.abilityParams.task.slice(0, 120)
				: undefined,
		commandPreview: `${command.slice(0, 4000)}${command.length > 4000 ? "…" : ""}`,
		toolCallId: sctx.toolCallId,
		sessionKey: sctx.sessionKey,
	});
	const startedAt = Date.now();
	let result: AbilityCliExecResult;
	try {
		result = await exec(command, watchdogMs);
	} catch (e) {
		const originalErrorCode = thrownErrorCode(e);
		const raw: RawResponse = {
			code: TRANSPORT_ERR,
			...(originalErrorCode !== undefined
				? { errorCode: originalErrorCode }
				: {}),
			source: "transport",
			message: `ability-cli spawn failed: ${String(e)}`,
			debug: { ok: false, exitCode: null },
		};
		log({
			stage: "wechat-ability-cli",
			phase: "response",
			abilityMethod: sctx.abilityMethod,
			code: raw.code,
			ok: false,
			ms: Date.now() - startedAt,
			message: raw.message,
		});
		return raw;
	}
	const raw = parseAbilityCliResponse(result);
	log({
		stage: "wechat-ability-cli",
		phase: "response",
		abilityMethod: sctx.abilityMethod,
		code: raw.code,
		atomicCode: raw.atomicCode,
		errorCode: raw.errorCode,
		source: raw.source,
		ok: isOk(raw),
		ms: Date.now() - startedAt,
		exitCode: result.exitCode,
		message: raw.message,
		debug: raw.debug,
	});
	return raw;
}

/**
 * Invoke a direct atomic ability while preserving the same adapter/CLI
 * transport split as the Alipay relay.
 */
export async function invokeDirectAbility(
	sctx: DirectAbilitySendCtx,
): Promise<RawResponse> {
	if (shouldUseNodesTransport(sctx)) {
		return invokeDirectAbilityViaNodes(sctx);
	}
	return invokeDirectAbilityViaAbilityCli(sctx);
}
