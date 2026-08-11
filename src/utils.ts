import { App, BasesEntry, BasesPropertyId } from "obsidian";

/**
 * Resolves a property from a BasesEntry, resolving image paths inside the vault,
 * and returning undefined if the value is missing or equal to "null".
 */
export function resolveHintValue(
	app: App,
	entry: BasesEntry,
	propertyId: BasesPropertyId | undefined,
): string | undefined {
	const raw = propertyId ? entry.getValue(propertyId)?.toString() : undefined;
	if (!raw || raw === "null") {
		return undefined;
	}
	if (raw.startsWith("images/")) {
		const file = app.vault.getFileByPath(raw);
		return file ? app.vault.getResourcePath(file) : raw;
	}
	return raw;
}
