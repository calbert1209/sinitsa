import { App, BasesEntry, BasesPropertyId } from "obsidian";
import type { Slide } from "./store";

export const VAULT_IMAGE_PREFIX = "images/";
export const NULL_VALUE_TEXT = "null";

/**
 * Resolves a property from a BasesEntry into a Slide, resolving image paths inside the vault,
 * and returning undefined if the value is missing or equal to "null".
 */
export function resolveSlide(
	app: App,
	entry: BasesEntry,
	propertyId: BasesPropertyId | undefined,
	label: string,
): Slide | undefined {
	const raw = propertyId ? entry.getValue(propertyId)?.toString() : undefined;
	if (!raw || raw === NULL_VALUE_TEXT) {
		return undefined;
	}
	if (raw.startsWith(VAULT_IMAGE_PREFIX)) {
		const file = app.vault.getFileByPath(raw);
		if (file) {
			return {
				label,
				content: {
					kind: "image",
					src: app.vault.getResourcePath(file),
					alt: label || file.basename,
				},
			};
		}
		return {
			label,
			content: { kind: "text", text: raw },
		};
	}
	return {
		label,
		content: { kind: "text", text: raw },
	};
}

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
	if (!raw || raw === NULL_VALUE_TEXT) {
		return undefined;
	}
	if (raw.startsWith(VAULT_IMAGE_PREFIX)) {
		const file = app.vault.getFileByPath(raw);
		return file ? app.vault.getResourcePath(file) : raw;
	}
	return raw;
}

/**
 * Parses a raw score value into a finite number, defaulting to 0 for invalid or missing values.
 */
export function parseScore(raw: unknown): number {
	if (typeof raw === "number") {
		return Number.isFinite(raw) ? raw : 0;
	}
	if (typeof raw === "string") {
		const trimmed = raw.trim();
		if (trimmed === "") {
			return 0;
		}
		const parsed = Number(trimmed);
		return Number.isFinite(parsed) ? parsed : 0;
	}
	return 0;
}
