// Adapter 环境：经 api.runtime.nodes（NodesProxy → botagent /v1/nodes/invoke）下发，
// 不经 gateway tools.invoke，也不 spawn ability-cli。

// 字段对齐宿主契约 RuntimeNodeListResult（openclaw/plugin-sdk runtime/types.d.ts）。
// 注意：宿主**不下发 deviceId**，设备 id 只内嵌在 displayName 第二个括号里；
// 早期版本在此声明过 deviceId? 并按它匹配，运行时永不命中，是死代码。
export interface RuntimeNode {
	nodeId?: string;
	displayName?: string;
	remoteIp?: string;
	connected?: boolean;
	requestId?: string;
	pendingRequestId?: string;
	status?: string;
	state?: string;
	pairingStatus?: string;
	approvalState?:
		| "approved"
		| "pending-approval"
		| "pending-reapproval"
		| "unapproved";
	paired?: boolean;
	approvedAtMs?: number;
	/** 该节点支持的 command 列表；缺失 ⇒ 能力未知（放行，不误杀） */
	commands?: string[];
}

export interface NodesInvokeRuntime {
	list?: (params?: {
		connected?: boolean;
	}) => Promise<{ nodes?: RuntimeNode[] }>;
	invoke: (call: {
		nodeId: string;
		command: string;
		params?: unknown;
		timeoutMs?: number;
	}) => Promise<unknown>;
}

/** 只依赖 nodes.list 的子集（= PluginRuntime["nodes"] 的子集，便于测试注入 stub）。 */
export type NodesRuntimeLike = Pick<NodesInvokeRuntime, "list">;

export interface RelayInvokeCtx {
	target: string;
	/** 端侧 AppFunction 形参 target，缺省回落云侧渠道标识。 */
	relayTarget?: string;
	relayMethod: string;
	timeout: number;
	nodeInvokeCommand?: string;
	nodeId?: string;
	nodeName?: string;
	deviceId?: string;
	traceId?: string;
	toolCallId?: string;
	stepclaw?: Record<string, unknown>;
	appPackageName?: string;
	appProductVersion?: string;
	logTelemetry?: (event: Record<string, unknown>) => void;
}

/**
 * Context for a direct atomic-ability invocation.
 *
 * Unlike the Alipay relay envelope, a direct ability call sends the
 * user-facing params object as-is (for WeChat this is
 * `{ target, payload, timeout }`). Routing/trace fields stay outside that
 * object so the device-side ability receives only its declared input schema.
 */
export interface DirectAbilityInvokeCtx {
	abilityMethod: string;
	abilityParams: Record<string, unknown>;
	timeout: number;
	nodeInvokeCommand?: string;
	nodeId?: string;
	nodeName?: string;
	deviceId?: string;
	traceId?: string;
	toolCallId?: string;
	stepclaw?: Record<string, unknown>;
}

function firstNonEmpty(...values: Array<string | undefined>): string {
	for (const v of values) {
		if (typeof v === "string" && v.trim()) return v.trim();
	}
	return "";
}

/** 目标设备不在线 / 不在 node.list 里（对齐 SDK `unknown node: q (known: …)` 语义）。 */
export class NodeOfflineError extends Error {}

/** 命中的节点明确不支持目标 command。 */
export class NodeCapabilityError extends Error {}

/** 归一 node key：小写 + 非字母数字折叠成 `-`，对括号/空格差异免疫（对齐 SDK normalizeNodeKey）。 */
export function normalizeNodeKey(value: string): string {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/gu, "-")
		.replace(/^-+/u, "")
		.replace(/-+$/u, "");
}

const TWO_PART_NAME = /^(.+?)\s*\(([^)]+)\)\s*\(([^)]+)\)$/u;
const ONE_PART_NAME = /^(.+?)\s*\(([^)]+)\)$/u;

/**
 * Operator 形态归一成 Node 形态。同一台设备重连可能注册成 Operator 身份，
 * 前缀不同会导致名字匹配不上。语义对齐 ability-params-inject 的 parseDisplayName。
 */
export function normalizeAgentBusName(name: string): string {
	const trimmed = name.trim();
	const two = trimmed.match(TWO_PART_NAME);
	if (two) {
		return two[1] === "AgentBus Operator"
			? `AgentBus Node (${two[2]}) (${two[3]})`
			: trimmed;
	}
	const one = trimmed.match(ONE_PART_NAME);
	if (one && one[1] === "AgentBus Operator") return `AgentBus Node (${one[2]})`;
	return trimmed;
}

/** 取 display_name 第二个括号组 = deviceId（`AgentBus Node (昵称) (deviceId)`）。 */
export function parseDeviceIdFromName(name?: string): string | undefined {
	return name?.trim().match(TWO_PART_NAME)?.[3];
}

/** 能力预检：commands 明确不含目标 command 才拒；缺失/为空 ⇒ 能力未知 ⇒ 放行，不误杀。 */
function assertCommandSupported(node: RuntimeNode, command?: string): void {
	const want = command?.trim() || "ability.call";
	const commands = node.commands;
	if (
		Array.isArray(commands) &&
		commands.length > 0 &&
		!commands.includes(want)
	) {
		throw new NodeCapabilityError(
			`node does not support '${want}': ${node.displayName || node.nodeId} (commands: ${commands.join(", ")})`,
		);
	}
}
function matchesTarget(node: RuntimeNode, targets: string[]): boolean {
	const nodeId = node.nodeId?.trim();
	if (nodeId && targets.includes(nodeId)) return true;

	const displayName = node.displayName?.trim();
	if (displayName) {
		const normalizedDisplayName = normalizeNodeKey(
			normalizeAgentBusName(displayName),
		);
		if (
			targets.some(
				(target) =>
					normalizeNodeKey(normalizeAgentBusName(target)) ===
					normalizedDisplayName,
			)
		) {
			return true;
		}
	}

	const deviceId = parseDeviceIdFromName(displayName);
	return !!deviceId && targets.includes(deviceId);
}

function isPairedNode(node: RuntimeNode): boolean {
	const record = node as Record<string, unknown>;
	const status = firstNonEmpty(
		node.approvalState,
		node.pairingStatus,
		node.status,
		node.state,
	).toLowerCase();
	if (
		[
			"pending",
			"requested",
			"request",
			"unpaired",
			"pending-approval",
			"unapproved",
		].includes(status)
	) {
		return false;
	}
	if (node.paired === false) return false;
	if (
		node.paired !== true &&
		((typeof record.requestId === "string" && record.requestId.trim()) ||
			(typeof node.pendingRequestId === "string" &&
				node.pendingRequestId.trim()))
	) {
		return false;
	}
	return typeof node.nodeId === "string" && node.nodeId.trim().length > 0;
}

function isPreferredPairedNode(node: RuntimeNode): boolean {
	if (node.paired === true) return true;
	if (
		node.approvalState === "approved" ||
		node.approvalState === "pending-reapproval"
	) {
		return true;
	}
	return (
		typeof node.approvedAtMs === "number" && Number.isFinite(node.approvedAtMs)
	);
}

function summarizeNodeForLog(node: RuntimeNode): Record<string, unknown> {
	return {
		nodeId: node.nodeId,
		displayName: node.displayName,
		deviceId: parseDeviceIdFromName(node.displayName),
		connected: node.connected,
		requestId: node.requestId,
		pendingRequestId: node.pendingRequestId,
		status: node.status,
		state: node.state,
		pairingStatus: node.pairingStatus,
		approvalState: node.approvalState,
		paired: node.paired,
		approvedAtMs: node.approvedAtMs,
		commands: node.commands,
		isPairedNode: isPairedNode(node),
		isPreferredPairedNode: isPreferredPairedNode(node),
	};
}

function sameDeviceTarget(nodes: RuntimeNode[]): boolean {
	const labels = new Set(
		nodes.map((node) => {
			const displayName = node.displayName?.trim();
			return displayName
				? normalizeNodeKey(normalizeAgentBusName(displayName))
				: node.nodeId?.trim() || "";
		}),
	);
	labels.delete("");
	return labels.size === 1;
}

function pickUniqueNode(
	nodes: RuntimeNode[],
	targets: string[],
	logTelemetry?: (event: Record<string, unknown>) => void,
): RuntimeNode | undefined {
	const matches = nodes.filter(
		(node) => isPairedNode(node) && matchesTarget(node, targets),
	);
	logTelemetry?.({
		stage: "node-resolve",
		phase: "candidates",
		targets,
		onlineCount: nodes.length,
		matchCount: matches.length,
		matches: matches.map(summarizeNodeForLog),
	});
	if (matches.length === 0) return undefined;

	const exactNodeId = matches.filter(
		(node) => node.nodeId && targets.includes(node.nodeId),
	);
	if (exactNodeId.length === 1) {
		logTelemetry?.({
			stage: "node-resolve",
			phase: "picked",
			reason: "exact-node-id",
			picked: summarizeNodeForLog(exactNodeId[0]),
		});
		return exactNodeId[0];
	}
	if (matches.length === 1) {
		logTelemetry?.({
			stage: "node-resolve",
			phase: "picked",
			reason: "single-match",
			picked: summarizeNodeForLog(matches[0]),
		});
		return matches[0];
	}

	// node.list may contain both a Pending request row and a Paired row with the
	// same displayName/deviceId. Route only to the approved/paired entry instead
	// of treating the duplicate displayName as ambiguous/offline.
	const pairedMatches = matches.filter(isPreferredPairedNode);
	if (pairedMatches.length === 1) {
		logTelemetry?.({
			stage: "node-resolve",
			phase: "picked",
			reason: "preferred-paired",
			picked: summarizeNodeForLog(pairedMatches[0]),
		});
		return pairedMatches[0];
	}
	const exactPairedNodeId = pairedMatches.filter(
		(node) => node.nodeId && targets.includes(node.nodeId),
	);
	if (exactPairedNodeId.length === 1) {
		logTelemetry?.({
			stage: "node-resolve",
			phase: "picked",
			reason: "exact-preferred-paired-node-id",
			picked: summarizeNodeForLog(exactPairedNodeId[0]),
		});
		return exactPairedNodeId[0];
	}

	if (sameDeviceTarget(matches)) {
		logTelemetry?.({
			stage: "node-resolve",
			phase: "picked",
			reason: "same-device-first-match",
			matchCount: matches.length,
			picked: summarizeNodeForLog(matches[0]),
			matches: matches.map(summarizeNodeForLog),
		});
		return matches[0];
	}

	logTelemetry?.({
		stage: "node-resolve",
		phase: "ambiguous",
		targets,
		matchCount: matches.length,
		preferredPairedCount: pairedMatches.length,
		matches: matches.map(summarizeNodeForLog),
	});

	throw new NodeOfflineError(
		`ambiguous node: ${targets[0]} (matches: ${matches
			.map((node) => node.displayName || node.nodeId || "(unknown)")
			.join(", ")})`,
	);
}

/**
 * 解析 nodeId：优先按 nodes.list 匹配 deviceId/nodeId/nodeName 得到真实 runtime nodeId；
 * 对齐 rc40 行为，匹配不到但只有一个在线节点时用该节点兜底，列表空/异常时直传注入目标。
 * 没有目标时不猜测设备，直接按缺目标处理。
 */
export async function resolveNodeIdForInvoke(
	nodes: NodesInvokeRuntime,
	ctx: Pick<
		RelayInvokeCtx,
		"nodeId" | "nodeName" | "deviceId" | "nodeInvokeCommand" | "logTelemetry"
	>,
): Promise<string> {
	const directTarget = firstNonEmpty(ctx.nodeId, ctx.deviceId, ctx.nodeName);
	const targets = [ctx.nodeId, ctx.deviceId, ctx.nodeName]
		.map((value) => value?.trim())
		.filter((value): value is string => !!value);

	if (targets.length > 0) {
		if (!nodes.list) return directTarget;

		let listResult: { nodes?: RuntimeNode[] };
		try {
			listResult = await nodes.list({ connected: true });
		} catch {
			return directTarget;
		}

		let online = (listResult?.nodes ?? []).filter(
			(n) => n && n.connected !== false,
		);
		ctx.logTelemetry?.({
			stage: "node-resolve",
			phase: "list",
			targets,
			totalCount: listResult?.nodes?.length ?? 0,
			onlineCount: online.length,
			onlineNodes: online.map(summarizeNodeForLog),
		});

		if (online.length === 0) {
			try {
				listResult = await nodes.list();
				online = (listResult?.nodes ?? []).filter(
					(n) => n && n.connected !== false,
				);
				ctx.logTelemetry?.({
					stage: "node-resolve",
					phase: "list-all-fallback",
					targets,
					totalCount: listResult?.nodes?.length ?? 0,
					onlineCount: online.length,
					onlineNodes: online.map(summarizeNodeForLog),
				});
			} catch {
				return directTarget;
			}
		}

		const picked = pickUniqueNode(online, targets, ctx.logTelemetry);
		if (picked?.nodeId) {
			assertCommandSupported(picked, ctx.nodeInvokeCommand);
			return picked.nodeId;
		}

		if (online.length === 1 && online[0]?.nodeId) {
			ctx.logTelemetry?.({
				stage: "node-resolve",
				phase: "picked",
				reason: "single-online-fallback",
				targets,
				picked: summarizeNodeForLog(online[0]),
			});
			assertCommandSupported(online[0], ctx.nodeInvokeCommand);
			return online[0].nodeId;
		}

		if (online.length === 0) return directTarget;

		throw new NodeOfflineError(`node unavailable: ${directTarget}`);
	}

	throw new NodeOfflineError("node required: no node target was provided");
}

function buildRelayAbilityParams(
	payload: Buffer,
	ctx: RelayInvokeCtx,
): Record<string, unknown> {
	const node = firstNonEmpty(ctx.nodeId, ctx.nodeName);
	const stepclaw =
		ctx.stepclaw && Object.keys(ctx.stepclaw).length > 0
			? ctx.stepclaw
			: undefined;
	return {
		target: ctx.relayTarget ?? ctx.target,
		payload: payload.toString("base64"),
		timeout: ctx.timeout,
		...(ctx.appPackageName || ctx.appProductVersion
			? {
					app: {
						...(ctx.appPackageName ? { packageName: ctx.appPackageName } : {}),
						...(ctx.appProductVersion
							? { productVersion: ctx.appProductVersion }
							: {}),
					},
				}
			: {}),
		...(node ? { node } : {}),
		...(ctx.deviceId ? { deviceId: ctx.deviceId } : {}),
		...(ctx.traceId ? { traceId: ctx.traceId } : {}),
		...(ctx.toolCallId ? { toolCallId: ctx.toolCallId } : {}),
		...(stepclaw ? { _stepclaw_: stepclaw } : {}),
	};
}

export function buildRelayNodesInvokeCall(
	payload: Buffer,
	ctx: RelayInvokeCtx,
	nodeId: string,
) {
	const innerParams = buildRelayAbilityParams(payload, ctx);
	const command = ctx.nodeInvokeCommand?.trim() || "ability.call";
	return {
		nodeId,
		command,
		params: {
			method: ctx.relayMethod,
			// ability.call 契约：params 为对象（对齐 ability-tools buildLocalInvokeParamsObject）
			params: innerParams,
			...(ctx.stepclaw ? { _stepclaw_: ctx.stepclaw } : {}),
		},
		timeoutMs: ctx.timeout,
	};
}

/** Build a nodes.invoke call for a direct atomic ability (no A2A relay envelope). */
export function buildDirectAbilityNodesInvokeCall(
	ctx: DirectAbilityInvokeCtx,
	nodeId: string,
) {
	const command = ctx.nodeInvokeCommand?.trim() || "ability.call";
	const stepclaw =
		ctx.stepclaw && Object.keys(ctx.stepclaw).length > 0
			? ctx.stepclaw
			: undefined;
	return {
		nodeId,
		command,
		params: {
			method: ctx.abilityMethod,
			params: ctx.abilityParams,
			...(stepclaw ? { _stepclaw_: stepclaw } : {}),
		},
		timeoutMs: ctx.timeout,
	};
}
