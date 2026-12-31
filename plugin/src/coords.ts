// 坐标串解析：把 "经度,纬度"（经度在前）转成 A2A metadata.position 需要的
// { latitude, longitude } 对象。经度在前的约定与其它位置类能力保持一致，
// 模型可跨工具复用同一坐标格式。

/** 解析 "经度,纬度" → { latitude, longitude }。
 *  非字符串 / 非两段 / 空值 / 非数值一律返回 undefined（视为未提供，不透传非法坐标）。 */
export function parseLocation(
	v: unknown,
): { latitude: string; longitude: string } | undefined {
	if (typeof v !== "string") return undefined;
	const parts = v.split(",").map((s) => s.trim());
	if (parts.length !== 2) return undefined;
	const [lng, lat] = parts; // 约定：经度在前，纬度在后
	if (!lng || !lat) return undefined;
	if (!Number.isFinite(Number(lng)) || !Number.isFinite(Number(lat)))
		return undefined;
	return { latitude: lat, longitude: lng };
}
