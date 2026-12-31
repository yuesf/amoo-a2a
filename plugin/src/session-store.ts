// 多轮会话：中性轮次落地 os.tmpdir，sessionKey↔contextId 索引。
// 会话级临时：进程重启 / 系统清理 /tmp 后历史即丢（设计预期）。
// 原子写：.tmp + renameSync + mode 0o600 + version（同 content-audit/state-persist 模式）。

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { NeutralTurn } from "./codec.js";

export interface SessionRecord {
	version: 1;
	contextId: string;
	provider: string;
	lastMessageId?: string;
	updatedAt: string;
	turns: NeutralTurn[];
	/** 最近一次 A2UI 卡片的 surfaceId（对话内闭环 MCP）：上行事件（_stepclaw_.a2ui）
	 *  未显式给 surfaceId 时从这里回落，省得模型每次都要自己从 _meta.a2ui 里翻。 */
	surfaceId?: string;
}

export interface SessionStore {
	resolveContextId(sessionKey: string): string | undefined;
	loadSession(contextId: string): SessionRecord | undefined;
	saveSession(record: SessionRecord): void;
	linkSessionKeyToContext(sessionKey: string, contextId: string): void;
}

const SAFE_ID = /^[A-Za-z0-9._-]{1,128}$/u;

function isSafeId(id: string): boolean {
	return SAFE_ID.test(id);
}

export class FileSessionStore implements SessionStore {
	private readonly dir: string;
	private readonly indexFile: string;

	constructor(dir?: string) {
		this.dir = dir ?? path.join(os.tmpdir(), "a2a-third-party-sessions");
		this.indexFile = path.join(this.dir, "index.json");
	}

	private ensureDir(): void {
		if (!fs.existsSync(this.dir)) {
			fs.mkdirSync(this.dir, { recursive: true });
		}
	}

	private atomicWrite(file: string, content: string): void {
		this.ensureDir();
		const tmp = `${file}.tmp`;
		fs.writeFileSync(tmp, content, { encoding: "utf8", mode: 0o600 });
		fs.renameSync(tmp, file);
	}

	private readIndex(): Record<string, { contextId: string }> {
		try {
			const raw = fs.readFileSync(this.indexFile, "utf8");
			const parsed = JSON.parse(raw) as unknown;
			if (parsed && typeof parsed === "object") {
				return parsed as Record<string, { contextId: string }>;
			}
		} catch {
			// 缺失/损坏 → 空索引
		}
		return {};
	}

	resolveContextId(sessionKey: string): string | undefined {
		if (!sessionKey) return undefined;
		const entry = this.readIndex()[sessionKey];
		const contextId = entry?.contextId;
		return contextId && isSafeId(contextId) ? contextId : undefined;
	}

	loadSession(contextId: string): SessionRecord | undefined {
		if (!isSafeId(contextId)) return undefined;
		try {
			const raw = fs.readFileSync(
				path.join(this.dir, `${contextId}.json`),
				"utf8",
			);
			const parsed = JSON.parse(raw) as SessionRecord;
			if (parsed && parsed.version === 1 && Array.isArray(parsed.turns)) {
				return parsed;
			}
		} catch {
			// 缺失/损坏 → undefined
		}
		return undefined;
	}

	saveSession(record: SessionRecord): void {
		if (!isSafeId(record.contextId)) return;
		this.atomicWrite(
			path.join(this.dir, `${record.contextId}.json`),
			JSON.stringify(record),
		);
	}

	linkSessionKeyToContext(sessionKey: string, contextId: string): void {
		if (!sessionKey || !isSafeId(contextId)) return;
		const index = this.readIndex();
		index[sessionKey] = { contextId };
		this.atomicWrite(this.indexFile, JSON.stringify(index));
	}
}

/** 合并上轮 turns + 本轮（服务端未回填 history 时用） */
export function mergeTurns(
	prior: NeutralTurn[] | undefined,
	current: NeutralTurn,
	max: number,
): NeutralTurn[] {
	const merged = [...(prior ?? []), current];
	return merged.slice(-max);
}
