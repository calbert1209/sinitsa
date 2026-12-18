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

	test("returns missing-image slide when images/... file is missing", () => {
		const { app } = createMockApp();
		const file = createMockFile("notes/word.md");
		const entry = createMockEntry(file, {
			"note.image": "images/missing.png",
		});

		expect(
			resolveSlide(app, entry, "note.image" as BasesPropertyId, "Image"),
		).toEqual({
			label: "Image",
			content: { kind: "missing-image", path: "images/missing.png" },
		});
	});

	test("resolves any vault path ending with a supported image extension (case-insensitive)", () => {
		const extensions = ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "BMP"];
		for (const ext of extensions) {
			const imagePath = `assets/bird.${ext}`;
			const imageFile = createMockFile(imagePath);
			const { app } = createMockApp({
				vaultFiles: { [imagePath]: imageFile },
			});
			const entry = createMockEntry(createMockFile("notes/word.md"), {
				"note.image": imagePath,
			});

			expect(
				resolveSlide(app, entry, "note.image" as BasesPropertyId, ""),
			).toEqual({
				label: "",
				content: {
					kind: "image",
					src: `app://local/${imagePath}`,
					alt: "bird",
				},
			});
		}
	});

	test("returns missing-image slide when vault path with image extension is not found", () => {
		const { app } = createMockApp();
		const entry = createMockEntry(createMockFile("notes/word.md"), {
			"note.image": "assets/missing.webp",
		});

		expect(
			resolveSlide(app, entry, "note.image" as BasesPropertyId, "Photo"),
		).toEqual({
			label: "Photo",
			content: { kind: "missing-image", path: "assets/missing.webp" },
		});
	});

	test("resolves wikilink and embed image syntax via metadataCache.getFirstLinkpathDest", () => {
		const imageFile = createMockFile("media/titmouse.png");
		const { app } = createMockApp();
		const getFirstLinkpathDest = vi.fn(() => imageFile);
		app.metadataCache.getFirstLinkpathDest = getFirstLinkpathDest;
		const noteFile = createMockFile("notes/word.md");
		const entry = createMockEntry(noteFile, {
			"note.link": "[[media/titmouse.png]]",
			"note.embed": "![[titmouse.png|200]]",
		});

		expect(
			resolveSlide(app, entry, "note.link" as BasesPropertyId, ""),
		).toEqual({
			label: "",
			content: {
				kind: "image",
				src: "app://local/media/titmouse.png",
				alt: "titmouse",
			},
		});
		expect(getFirstLinkpathDest).toHaveBeenCalledWith(
			"media/titmouse.png",
			"notes/word.md",
		);

		expect(
			resolveSlide(app, entry, "note.embed" as BasesPropertyId, "Bird"),
		).toEqual({
			label: "Bird",
			content: {
				kind: "image",
				src: "app://local/media/titmouse.png",
				alt: "Bird",
			},
		});
		expect(getFirstLinkpathDest).toHaveBeenCalledWith(
			"titmouse.png",
			"notes/word.md",
		);
	});

	test("returns missing-image for unresolved image wikilinks and text for non-image wikilinks", () => {
		const { app } = createMockApp();
		app.metadataCache.getFirstLinkpathDest = vi.fn(() => null);
		const entry = createMockEntry(createMockFile("notes/word.md"), {
			"note.missingImg": "![[absent.jpg|alt]]",
			"note.noteLink": "[[Other Note]]",
		});

		expect(
			resolveSlide(app, entry, "note.missingImg" as BasesPropertyId, "Img"),
		).toEqual({
			label: "Img",
			content: { kind: "missing-image", path: "absent.jpg" },
		});

		expect(
			resolveSlide(app, entry, "note.noteLink" as BasesPropertyId, "Ref"),
		).toEqual({
			label: "Ref",
			content: { kind: "text", text: "[[Other Note]]" },
		});
	});

	test("resolves http(s) URLs with image extensions and leaves other URLs as text", () => {
		const { app } = createMockApp();
		const entry = createMockEntry(createMockFile("notes/word.md"), {
			"note.httpsImg": "https://example.com/photos/bird.png?w=400",
			"note.httpImg": "http://example.com/bird.svg",
			"note.pageUrl": "https://example.com/articles/bird",
		});

		expect(
			resolveSlide(app, entry, "note.httpsImg" as BasesPropertyId, ""),
		).toEqual({
			label: "",
			content: {
				kind: "image",
				src: "https://example.com/photos/bird.png?w=400",
				alt: "word",
			},
		});

		expect(
			resolveSlide(app, entry, "note.httpImg" as BasesPropertyId, "Diagram"),
		).toEqual({
			label: "Diagram",
			content: {
				kind: "image",
				src: "http://example.com/bird.svg",
				alt: "Diagram",
			},
		});

		expect(
			resolveSlide(app, entry, "note.pageUrl" as BasesPropertyId, "Link"),
		).toEqual({
			label: "Link",
			content: {
				kind: "text",
				text: "https://example.com/articles/bird",
			},
		});
	});

	test("falls back to entry.file.basename when label and file.basename are empty", () => {
		const imageFile = createMockFile("images/.png");
		imageFile.basename = "";
		const { app } = createMockApp({
			vaultFiles: { "images/.png": imageFile },
		});
		const entry = createMockEntry(createMockFile("notes/sinitsa.md"), {
			"note.image": "images/.png",
		});

		expect(
			resolveSlide(app, entry, "note.image" as BasesPropertyId, ""),
		).toEqual({
			label: "",
			content: {
				kind: "image",
				src: "app://local/images/.png",
				alt: "sinitsa",
			},
		});
	});

	test("returns rich slide for non-StringValue Value with renderTo and invokes renderTo with app.renderContext", () => {
		const { app } = createMockApp();
		const renderTo = vi.fn((el: HTMLElement) => {
			const span = document.createElement("span");
			span.textContent = "2026-12-18";
			el.appendChild(span);
		});
		class DateValue {
			toString() {
				return "2026-12-18";
			}
			renderTo = renderTo;
		}
		const dateValue = new DateValue();
		const entry = {
			file: createMockFile("notes/word.md"),
			getValue: vi.fn(() => dateValue),
		} as unknown as BasesEntry;

		const slide = resolveSlide(
			app,
			entry,
			"note.date" as BasesPropertyId,
			"Date",
		);

		expect(slide?.label).toBe("Date");
		expect(slide?.content.kind).toBe("rich");
		if (slide?.content.kind === "rich") {
			expect(slide.content.text).toBe("2026-12-18");
			const host = document.createElement("div");
			slide.content.render(host);
			expect(renderTo).toHaveBeenCalledWith(host, app.renderContext);
		}
	});

	test("returns rich slide for StringValue with renderTo when raw contains wikilink or markdown link, and text for plain StringValue", () => {
		const { app } = createMockApp();
		class StringValue {
			constructor(private readonly value: string) {}
			toString() {
				return this.value;
			}
			renderTo = vi.fn();
		}

		const plain = new StringValue("titmouse");
		const wikilink = new StringValue("[[Other Note]]");
		const markdownLink = new StringValue("[Docs](https://example.com)");
		const values: Record<string, StringValue> = {
			"note.plain": plain,
			"note.wikilink": wikilink,
			"note.md": markdownLink,
		};
		const entry = {
			file: createMockFile("notes/word.md"),
			getValue: vi.fn((propId: BasesPropertyId) => values[propId]),
		} as unknown as BasesEntry;

		expect(
			resolveSlide(app, entry, "note.plain" as BasesPropertyId, "Plain"),
		).toEqual({
			label: "Plain",
			content: { kind: "text", text: "titmouse" },
		});

		const wikiSlide = resolveSlide(
			app,
			entry,
			"note.wikilink" as BasesPropertyId,
			"Wiki",
		);
		expect(wikiSlide?.content.kind).toBe("rich");
		if (wikiSlide?.content.kind === "rich") {
			const el = document.createElement("div");
			wikiSlide.content.render(el);
			expect(wikilink.renderTo).toHaveBeenCalledWith(el, app.renderContext);
		}

		const mdSlide = resolveSlide(
			app,
			entry,
			"note.md" as BasesPropertyId,
			"Link",
		);
		expect(mdSlide?.content.kind).toBe("rich");
		if (mdSlide?.content.kind === "rich") {
			const el = document.createElement("div");
			mdSlide.content.render(el);
			expect(markdownLink.renderTo).toHaveBeenCalledWith(
				el,
				app.renderContext,
			);
		}
	});

	test("falls back to empty renderContext object when app.renderContext is undefined and keeps images as image/missing-image", () => {
		const { app } = createMockApp();
		delete (app as { renderContext?: unknown }).renderContext;
		const renderTo = vi.fn();
		const listValue = {
			toString: () => "a, b",
			renderTo,
		};
		const imageValue = {
			toString: () => "images/missing.png",
			renderTo: vi.fn(),
		};
		const entry = {
			file: createMockFile("notes/word.md"),
			getValue: vi.fn((propId: BasesPropertyId) =>
				propId === "note.list" ? listValue : imageValue,
			),
		} as unknown as BasesEntry;

		const listSlide = resolveSlide(
			app,
			entry,
			"note.list" as BasesPropertyId,
			"List",
		);
		expect(listSlide?.content.kind).toBe("rich");
		if (listSlide?.content.kind === "rich") {
			const el = document.createElement("div");
			listSlide.content.render(el);
			expect(renderTo).toHaveBeenCalledWith(el, {});
		}

		expect(
			resolveSlide(app, entry, "note.img" as BasesPropertyId, "Img"),
		).toEqual({
			label: "Img",
			content: { kind: "missing-image", path: "images/missing.png" },
		});
		expect(imageValue.renderTo).not.toHaveBeenCalled();
	});
});
