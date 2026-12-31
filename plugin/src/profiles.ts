// 协议 Profile：把「A2A 标准协议」与各第三方「方言」收敛到统一中性模型。
// 内核 = 严格标准 A2A；方言只覆盖差异部分（defineProfile），其余复用内核。
// 下游（pipeline）只跟 ProtocolProfile 打交道，不感知具体厂商协议。

import {
	type BuildInput,
	buildPayload as stdBuildPayload,
	narrate as stdNarrate,
	type ParsedResult,
	parse as stdParse,
} from "./codec.js";
import type { TargetConfig } from "./config.js";
import {
	validateDialectResponse,
	validateRequest,
	validateStandardResponse,
	type ValidationResult,
} from "./validators.js";

export interface ProtocolProfile {
	/** profile 标识，对应 TargetConfig.profile */
	id: string;
	/** 组装端侧请求报文（请求侧方言：method/wrapParams/token 落点已由 TargetConfig 吸收） */
	buildPayload(cfg: TargetConfig, input: BuildInput): Buffer;
	/** 工具层 Response → 中性结果（响应侧方言：artifacts/status.message 等差异在此归一） */
	parse(raw: { data?: unknown }): ParsedResult;
	/** 中性结果 → 给模型/用户的自然语言 */
	narrate(parsed: ParsedResult): string;
	/** 可选：校验组装好的请求报文是否符合本 profile 的协议契约 */
	validateRequest?(payload: unknown): ValidationResult;
	/** 可选：校验工具层响应是否符合本 profile 的协议契约 */
	validateResponse?(raw: { data?: unknown }): ValidationResult;
}

/** 默认 profile id：守标准 A2A 的第三方无需任何代码改动，仅在 config 指定此 id */
export const STANDARD_PROFILE_ID = "a2a-standard";

/** 标准 A2A 内核：解析层已做「标准 + 方言」超集兼容（见 a2a-frames.partsOf） */
const standardProfile: ProtocolProfile = {
	id: STANDARD_PROFILE_ID,
	buildPayload: stdBuildPayload,
	parse: stdParse,
	narrate: stdNarrate,
	validateRequest,
	validateResponse: validateStandardResponse,
};

/**
 * 基于标准内核派生一个方言 profile：只覆盖与标准不同的部分。
 * 例：某第三方需要自定义转述文案，仅传 { narrate } 即可，其余沿用内核。
 */
export function defineProfile(
	id: string,
	overrides: Partial<Omit<ProtocolProfile, "id">> = {},
): ProtocolProfile {
	return { ...standardProfile, id, ...overrides };
}

// 支付宝生活服务：请求与标准一致（继承 validateRequest），响应为端侧方言
//（status 字符串 / artifact 单数），故覆盖 validateResponse 为宽松校验。
const alipayProfile = defineProfile("alipay", {
	validateResponse: validateDialectResponse,
});

const REGISTRY: Record<string, ProtocolProfile> = {
	[STANDARD_PROFILE_ID]: standardProfile,
	alipay: alipayProfile,
};

/** 注册一个 profile（接入新第三方方言时调用）；同 id 覆盖 */
export function registerProfile(profile: ProtocolProfile): void {
	REGISTRY[profile.id] = profile;
}

/** 按 id 取 profile；未知/缺省回落标准内核 */
export function getProfile(id?: string): ProtocolProfile {
	return (id && REGISTRY[id]) || standardProfile;
}
