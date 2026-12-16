import type { BasesEntry, BasesPropertyId } from "obsidian";
import { resolveHintValue } from "./utils";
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
});
