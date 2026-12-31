/** Plugin Adapter Service installs `globalThis.__pluginAdapterRuntime` at boot. */

export interface AdapterRuntimeInfo {
	host?: string;
	adapterVersion?: string;
	env?: string;
}

export function getAdapterRuntime(): AdapterRuntimeInfo | undefined {
	const g = globalThis as {
		__pluginAdapterRuntime?: { getRuntime?: () => AdapterRuntimeInfo | undefined };
	};
	return g.__pluginAdapterRuntime?.getRuntime?.();
}

/** True when running inside Plugin Adapter Service (host === "adapter"). */
export function isAdapterHost(): boolean {
	return getAdapterRuntime()?.host === "adapter";
}
