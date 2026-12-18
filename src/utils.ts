import { App, BasesEntry, BasesPropertyId, TFile } from "obsidian";
import type { Slide } from "./store";

export const VAULT_IMAGE_PREFIX = "images/";
export const NULL_VALUE_TEXT = "null";

const IMAGE_EXTENSION_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i;
const WIKILINK_RE = /^!?\[\[([^\]]+)\]\]$/;
const EXTERNAL_URL_RE = /^https?:\/\//i;

function hasImageExtension(path: string): boolean {
	return IMAGE_EXTENSION_RE.test(path);
}

function buildVaultImageSlide(
	app: App,
	entry: BasesEntry,
	label: string,
	file: TFile | null,
	missingPath: string,
): Slide {
	if (file) {
		return {
			label,
			content: {
				kind: "image",
				src: app.vault.getResourcePath(file),
				alt: label || file.basename || entry.file.basename,
			},
		};
	}
	return {
		label,
		content: { kind: "missing-image", path: missingPath },
	};
}

/**
 * Resolves a property from a BasesEntry into a Slide, resolving vault image paths,
 * image wikilinks/embeds, and external image URLs, and returning undefined if the
 * value is missing or equal to "null".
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

	const wikilinkMatch = WIKILINK_RE.exec(raw);
	if (wikilinkMatch) {
		const inner = wikilinkMatch[1];
		const pipeIndex = inner.indexOf("|");
		const linkpath = (
			pipeIndex >= 0 ? inner.slice(0, pipeIndex) : inner
		).trim();
		if (hasImageExtension(linkpath)) {
			const file =
				app.metadataCache.getFirstLinkpathDest?.(
					linkpath,
					entry.file.path,
				) ?? null;
			return buildVaultImageSlide(app, entry, label, file, linkpath);
		}
		return {
			label,
			content: { kind: "text", text: raw },
		};
	}

	if (EXTERNAL_URL_RE.test(raw)) {
		try {
			const url = new URL(raw);
			if (hasImageExtension(url.pathname)) {
				return {
					label,
					content: {
						kind: "image",
						src: raw,
						alt: label || entry.file.basename,
					},
				};
			}
		} catch {
			// Invalid URL falls back to text
		}
		return {
			label,
			content: { kind: "text", text: raw },
		};
	}

	if (raw.startsWith(VAULT_IMAGE_PREFIX) || hasImageExtension(raw)) {
		const file = app.vault.getFileByPath(raw);
		return buildVaultImageSlide(app, entry, label, file, raw);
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
