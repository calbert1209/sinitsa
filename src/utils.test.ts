import type { BasesEntry, BasesPropertyId } from "obsidian";
import { parseScore, resolveHintValue, resolveSlide } from "./utils";
import {
	createMockApp,
	createMockEntry,
	createMockFile,
} from "../test/factories";

describe(resolveHintValue.name, () => {
	test("returns undefined when propertyId is undefined", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": "hello" });

		const result = resolveHintValue(app, entry, undefined);

		expect(result).toBeUndefined();
		expect(entry.getValue).not.toHaveBeenCalled();
	});

	test("returns undefined when entry.getValue returns null", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": null });
		const propId = "note.meaning" as BasesPropertyId;

		expect(resolveHintValue(app, entry, propId)).toBeUndefined();
		expect(entry.getValue).toHaveBeenCalledWith(propId);
	});

	test("returns undefined when entry.getValue returns undefined", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const getValue = vi.fn(() => undefined);
		const entry = {
			file,
			getValue,
		} as unknown as BasesEntry;
		const propId = "note.meaning" as BasesPropertyId;

		expect(resolveHintValue(app, entry, propId)).toBeUndefined();
		expect(getValue).toHaveBeenCalledWith(propId);
	});

	test("returns undefined when entry.getValue returns an empty string", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": "" });

		expect(
			resolveHintValue(app, entry, "note.meaning" as BasesPropertyId),
		).toBeUndefined();
	});

	test('returns undefined when entry.getValue returns "null"', () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": "null" });

		expect(
			resolveHintValue(app, entry, "note.meaning" as BasesPropertyId),
		).toBeUndefined();
	});

	test("returns plain string values directly", () => {
		const { app, getFileByPath } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": "titmouse" });

		const result = resolveHintValue(
			app,
			entry,
			"note.meaning" as BasesPropertyId,
		);

		expect(result).toBe("titmouse");
		expect(getFileByPath).not.toHaveBeenCalled();
	});

	test("resolves images/... paths via vault.getFileByPath and vault.getResourcePath when file exists", () => {
		const imagePath = "images/sinitsa.png";
		const imageFile = createMockFile(imagePath);
		const { app, getFileByPath, getResourcePath } = createMockApp({
			vaultFiles: {
				[imagePath]: imageFile,
			},
		});
		const noteFile = createMockFile("notes/word.md");
		const entry = createMockEntry(noteFile, { "note.image": imagePath });

		const result = resolveHintValue(
			app,
			entry,
			"note.image" as BasesPropertyId,
		);

		expect(getFileByPath).toHaveBeenCalledWith(imagePath);
		expect(getResourcePath).toHaveBeenCalledWith(imageFile);
		expect(result).toBe(`app://local/${imagePath}`);
	});

	test("falls back to returning the raw images/... string when vault.getFileByPath returns null", () => {
		const imagePath = "images/missing.png";
		const { app, getFileByPath, getResourcePath } = createMockApp();
		const noteFile = createMockFile("notes/word.md");
		const entry = createMockEntry(noteFile, { "note.image": imagePath });

		const result = resolveHintValue(
			app,
			entry,
			"note.image" as BasesPropertyId,
		);

		expect(getFileByPath).toHaveBeenCalledWith(imagePath);
		expect(getResourcePath).not.toHaveBeenCalled();
		expect(result).toBe(imagePath);
	});

	test('returns undefined when entry.getValue returns a NullValue-like object with toString() === "null"', () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const nullValueLike = {
			toString: () => "null",
			isTruthy: () => false,
		};
		const entry = {
			file,
			getValue: vi.fn(() => nullValueLike),
		} as unknown as BasesEntry;

		expect(
			resolveHintValue(app, entry, "note.meaning" as BasesPropertyId),
		).toBeUndefined();
	});

	test("preserves numeric and boolean strings such as 0 and false", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, {
			"note.zero": 0 as unknown as string,
			"note.flag": false as unknown as string,
		});

		expect(
			resolveHintValue(app, entry, "note.zero" as BasesPropertyId),
		).toBe("0");
		expect(
			resolveHintValue(app, entry, "note.flag" as BasesPropertyId),
		).toBe("false");
	});
});

describe(parseScore.name, () => {
	test("returns finite numbers as-is", () => {
		expect(parseScore(0)).toBe(0);
		expect(parseScore(42)).toBe(42);
		expect(parseScore(-5.5)).toBe(-5.5);
	});

	test("returns 0 for non-finite numbers", () => {
		expect(parseScore(NaN)).toBe(0);
		expect(parseScore(Infinity)).toBe(0);
		expect(parseScore(-Infinity)).toBe(0);
	});

	test("parses valid numeric strings including whitespace", () => {
		expect(parseScore("75")).toBe(75);
		expect(parseScore("  32.5  ")).toBe(32.5);
		expect(parseScore("0")).toBe(0);
	});

	test("returns 0 for empty, whitespace-only, or invalid strings", () => {
		expect(parseScore("")).toBe(0);
		expect(parseScore("   ")).toBe(0);
		expect(parseScore("abc")).toBe(0);
		expect(parseScore("Infinity")).toBe(0);
	});

	test("returns 0 for null, undefined, booleans, and objects", () => {
		expect(parseScore(null)).toBe(0);
		expect(parseScore(undefined)).toBe(0);
		expect(parseScore(true)).toBe(0);
		expect(parseScore({})).toBe(0);
		expect(parseScore([])).toBe(0);
		expect(parseScore({ toString: () => "10" })).toBe(0);
	});
});

describe(resolveSlide.name, () => {
	test("returns undefined when propertyId is undefined or value is null/empty", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": "null" });

		expect(resolveSlide(app, entry, undefined, "Meaning")).toBeUndefined();
		expect(
			resolveSlide(app, entry, "note.meaning" as BasesPropertyId, "Meaning"),
		).toBeUndefined();
	});

	test("returns text slide for non-image values", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.meaning": "titmouse" });

		expect(
			resolveSlide(app, entry, "note.meaning" as BasesPropertyId, "Meaning"),
		).toEqual({
			label: "Meaning",
			content: { kind: "text", text: "titmouse" },
		});
	});

	test("returns image slide when images/... file exists in vault", () => {
		const imagePath = "images/bird.png";
		const imageFile = createMockFile(imagePath);
		const { app } = createMockApp({
			vaultFiles: { [imagePath]: imageFile },
		});
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, { "note.image": imagePath });

		expect(
			resolveSlide(app, entry, "note.image" as BasesPropertyId, "Image"),
		).toEqual({
			label: "Image",
			content: {
				kind: "image",
				src: "app://local/images/bird.png",
				alt: "Image",
			},
		});
	});

	test("returns text slide with raw path when images/... file is missing", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, {
			"note.image": "images/missing.png",
		});

		expect(
			resolveSlide(app, entry, "note.image" as BasesPropertyId, "Image"),
		).toEqual({
			label: "Image",
			content: { kind: "text", text: "images/missing.png" },
		});
	});
});
