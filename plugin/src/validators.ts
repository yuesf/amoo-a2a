// schema 校验：用 typebox 给「A2A 标准协议」的请求/响应定结构契约。
// 标准内核严格校验（status 必为对象、artifacts 复数、state 合法枚举）；
// 方言（如支付宝）用宽松 schema（status 允许字符串、artifact 允许单数）。
// 校验结果用于守门 + 可观测，不在解析路径上硬阻断——响应是外部输入，需保持鲁棒。

import { Type, type TSchema } from "typebox";
import { Value } from "typebox/value";
import {
	type A2AFrame,
	collectFrames,
	pickTerminalOrLastFrame,
	rawToText,
} from "./a2a-frames.js";

export interface ValidationResult {
	ok: boolean;
	errors: string[];
}

function check(schema: TSchema, value: unknown, max = 5): ValidationResult {
	if (Value.Check(schema, value)) return { ok: true, errors: [] };
	const errors: string[] = [];
	for (const e of Value.Errors(schema, value)) {
		const path = "path" in e ? e.path : "/";
		errors.push(`${path || "/"}: ${e.message}`);
		if (errors.length >= max) break;
	}
	return { ok: false, errors };
}

// ---- 公共片段（additionalProperties 放行扩展字段，避免误杀厂商扩展） ----
const Part = Type.Object(
	{
		kind: Type.Optional(Type.String()),
		text: Type.Optional(Type.String()),
		data: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
	},
	{ additionalProperties: true },
);
const Message = Type.Object(
	{
		role: Type.Optional(Type.String()),
		parts: Type.Optional(Type.Array(Part)),
		messageId: Type.Optional(Type.String()),
		contextId: Type.Optional(Type.String()),
	},
	{ additionalProperties: true },
);
const Artifact = Type.Object(
	{
		artifactId: Type.Optional(Type.String()),
		name: Type.Optional(Type.String()),
		parts: Type.Array(Part),
	},
	{ additionalProperties: true },
);
const TaskState = Type.Union(
	[
		"submitted",
		"working",
		"input-required",
		"auth-required",
		"completed",
		"failed",
		"canceled",
		"rejected",
		"unknown",
	].map((s) => Type.Literal(s)),
);
const RpcError = Type.Object(
	{ code: Type.Optional(Type.Number()), message: Type.Optional(Type.String()) },
	{ additionalProperties: true },
);

// ---- 标准 A2A 响应帧：status 必为对象 + state 合法枚举；产物用 artifacts 复数 ----
const StdStatus = Type.Object(
	{
		state: TaskState,
		message: Type.Optional(Message),
		timestamp: Type.Optional(Type.String()),
	},
	{ additionalProperties: true },
);
const StdResult = Type.Object(
	{
		status: Type.Optional(StdStatus),
		contextId: Type.Optional(Type.String()),
		artifacts: Type.Optional(Type.Array(Artifact)),
		message: Type.Optional(Message),
		parts: Type.Optional(Type.Array(Part)),
		kind: Type.Optional(Type.String()),
		id: Type.Optional(Type.String()),
		history: Type.Optional(Type.Unknown()),
	},
	{ additionalProperties: true },
);
const StdFrame = Type.Object(
	{
		jsonrpc: Type.Optional(Type.Literal("2.0")),
		id: Type.Optional(Type.Union([Type.String(), Type.Number(), Type.Null()])),
		result: Type.Optional(StdResult),
		error: Type.Optional(RpcError),
	},
	{ additionalProperties: true },
);

// ---- 方言（支付宝）响应帧：status 允许字符串简化版；产物允许 artifact 单数 ----
const DialectStatus = Type.Union([Type.String(), StdStatus]);
const DialectResult = Type.Object(
	{
		status: Type.Optional(DialectStatus),
		contextId: Type.Optional(Type.String()),
		artifact: Type.Optional(Artifact),
		artifacts: Type.Optional(Type.Array(Artifact)),
		message: Type.Optional(Message),
		parts: Type.Optional(Type.Array(Part)),
		history: Type.Optional(Type.Unknown()),
	},
	{ additionalProperties: true },
);
const DialectFrame = Type.Object(
	{
		jsonrpc: Type.Optional(Type.Literal("2.0")),
		id: Type.Optional(Type.Union([Type.String(), Type.Number(), Type.Null()])),
		result: Type.Optional(DialectResult),
		error: Type.Optional(RpcError),
	},
	{ additionalProperties: true },
);

// ---- 请求（JSON-RPC，message 可在 params.message 或顶层 message=扁平版） ----
const ReqParams = Type.Object(
	{
		message: Message,
		metadata: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
		history: Type.Optional(Type.Array(Message)),
	},
	{ additionalProperties: true },
);
const RequestSchema = Type.Object(
	{
		jsonrpc: Type.Literal("2.0"),
		id: Type.String(),
		method: Type.String(),
		params: Type.Optional(ReqParams),
		message: Type.Optional(Message),
	},
	{ additionalProperties: true },
);

function pickFrame(raw: { data?: unknown }): A2AFrame | undefined {
	return pickTerminalOrLastFrame(collectFrames(rawToText(raw.data)));
}

/** 校验组装好的请求报文（JSON-RPC + A2A message 结构）。标准/方言通用。 */
export function validateRequest(payload: unknown): ValidationResult {
	const base = check(RequestSchema, payload);
	if (!base.ok) return base;
	// 语义补充：message 必须存在于 params.message（标准）或顶层 message（扁平版）
	const p = payload as { params?: { message?: unknown }; message?: unknown };
	if (!p.params?.message && !p.message) {
		return {
			ok: false,
			errors: ["/: missing message (params.message or message)"],
		};
	}
	return { ok: true, errors: [] };
}

function validateFrame(
	schema: TSchema,
	raw: { data?: unknown },
): ValidationResult {
	const frame = pickFrame(raw);
	if (!frame) return { ok: false, errors: ["/: no parseable A2A frame"] };
	const base = check(schema, frame);
	if (!base.ok) return base;
	if (!frame.result && !frame.error) {
		return { ok: false, errors: ["/: frame must carry result or error"] };
	}
	return { ok: true, errors: [] };
}

/** 严格标准 A2A 响应校验（终态帧）。 */
export function validateStandardResponse(raw: {
	data?: unknown;
}): ValidationResult {
	return validateFrame(StdFrame, raw);
}

/** 方言（支付宝）响应校验：放行字符串 status 与单数 artifact。 */
export function validateDialectResponse(raw: {
	data?: unknown;
}): ValidationResult {
	return validateFrame(DialectFrame, raw);
}
