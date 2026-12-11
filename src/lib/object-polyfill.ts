export function stripUndefinedProperties<T = any>(
	obj: Record<string, T>,
): Record<string, T> {
	return Object.fromEntries(
		Object.entries(obj).filter(([_key, value]) => value != null),
	);
}
