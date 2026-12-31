// 插件内自动获取设备当前位置：adapter 宿主经 nodes.invoke 调 get_current_location。
// 当前未接入 pipeline（模型透传 location 为主路径）；保留模块供后续启用。

import {
	type NodesInvokeRuntime,
	resolveNodeIdForInvoke,
} from "./nodes-invoke.js";
import { isOk, unwrapNodesInvokeOutput } from "./transport.js";

export interface UserLoc {
	latitude: string;
	longitude: string;
}

export interface DeviceLocationArgs {
	nodeName?: string;
	deviceId?: string;
	traceId?: string;
	toolCallId?: string;
	stepclaw?: Record<string, unknown>;
	sessionId?: string;
	sessionKey?: string;
	timeoutMs: number;
	nodeInvokeCommand?: string;
	nodes?: NodesInvokeRuntime;
	logTelemetry?: (event: Record<string, unknown>) => void;
}

const LOCATION_ABILITY = "get_current_location";

function coordStr(v: unknown): string | undefined {
	if (typeof v === "number" && Number.isFinite(v)) return String(v);
	return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function coerceObject(v: unknown): Record<string, unknown> | undefined {
	if (typeof v === "string") {
		try {
			v = JSON.parse(v);
		} catch {
			return undefined;
		}
	}
	return v && typeof v === "object" && !Array.isArray(v)
		? (v as Record<string, unknown>)
		: undefined;
}

export function parseLocationResult(data: unknown): UserLoc | undefined {
	const root = coerceObject(data);
	if (!root) return undefined;
	const src =
		coerceObject(root.data) ??
		coerceObject(root.result) ??
		coerceObject(root.location) ??
		root;
	const latitude = coordStr(src.latitude) ?? coordStr(src.lat);
	const longitude =
		coordStr(src.longitude) ?? coordStr(src.lng) ?? coordStr(src.lon);
	return latitude && longitude ? { latitude, longitude } : undefined;
}

export async function resolveDeviceLocation(
	a: DeviceLocationArgs,
): Promise<UserLoc | undefined> {
	const nodes = a.nodes;
	const log = a.logTelemetry ?? (() => {});
	if (!nodes?.invoke) return undefined;
	const startedAt = Date.now();
	try {
		const nodeId = await resolveNodeIdForInvoke(nodes, {
			nodeName: a.nodeName,
			deviceId: a.deviceId,
		});
		const call = {
			nodeId,
			command: a.nodeInvokeCommand?.trim() || "ability.call",
			params: {
				method: LOCATION_ABILITY,
				params: {
					...(a.nodeName ? { node: a.nodeName } : {}),
					...(a.deviceId ? { deviceId: a.deviceId } : {}),
					...(a.traceId ? { traceId: a.traceId } : {}),
					...(a.toolCallId ? { toolCallId: a.toolCallId } : {}),
				},
				...(a.stepclaw ? { _stepclaw_: a.stepclaw } : {}),
			},
			timeoutMs: a.timeoutMs,
		};
		log({
			stage: "get-location",
			phase: "request",
			channel: "adapter-nodes-proxy",
			nodeId,
			ability: LOCATION_ABILITY,
		});
		const output = await nodes.invoke(call);
		const raw = unwrapNodesInvokeOutput(output);
		const loc = isOk(raw) ? parseLocationResult(raw.data) : undefined;
		log({
			stage: "get-location",
			phase: "response",
			ok: isOk(raw),
			found: !!loc,
			ms: Date.now() - startedAt,
		});
		return loc;
	} catch (e) {
		log({
			stage: "get-location",
			phase: "response",
			ok: false,
			error: String(e),
			ms: Date.now() - startedAt,
		});
		return undefined;
	}
}
