// 端侧 nodes.invoke 完整 telemetry 字段（request/response 不截断，便于对照 botagent/设备日志）。

import type { RawResponse } from "./transport.js";

export type NodesInvokeCallLike = {
	nodeId: string;
	command: string;
	params: Record<string, unknown>;
	timeoutMs?: number;
};

/** nodes.invoke 请求侧：完整 call + method/params 拆字段 */
export function nodesInvokeRequestLog(call: NodesInvokeCallLike) {
	const method =
		typeof call.params.method === "string" ? call.params.method : undefined;
	const innerParams = call.params.params;
	return {
		phase: "request" as const,
		nodeId: call.nodeId,
		invokeCommand: call.command,
		invokeTimeoutMs: call.timeoutMs,
		invokeMethod: method,
		invokeCall: call,
		invokeParams: innerParams ?? call.params,
	};
}

/** nodes.invoke 响应侧：完整 output + 归一后的 RawResponse */
export function nodesInvokeResponseLog(
	output: unknown,
	raw: RawResponse,
	ms: number,
	extra?: Record<string, unknown>,
) {
	return {
		phase: "response" as const,
		ok: raw.code === 0,
		ms,
		code: raw.code,
		invokeOutput: output,
		invokeResponse: raw,
		...(raw.data !== undefined ? { data: raw.data } : {}),
		...(raw.message ? { message: raw.message } : {}),
		...(raw.debug ? { debug: raw.debug } : {}),
		...extra,
	};
}
