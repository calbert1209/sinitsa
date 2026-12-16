import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "preact";
import { TFile } from "obsidian";
import { StaticSampleView, StaticSampleViewType } from "./index";
import { staticItemsSignal } from "../store";
import {
	createMockApp,
	createMockConfig,
	createMockController,
	createMockEntry,
	createMockFile,
	createMockQueryResult,
	createMockSettingsStore,
	MockAppContext,
} from "../../test/factories";

function createView(options?: {
	frontmatter?: Record<string, Record<string, unknown>>;
	vaultFiles?: Record<string, TFile>;
	configValues?: Record<string, unknown>;
	groups?: ReturnType<typeof createMockEntry>[][];
}) {
	const parentEl = document.createElement("div");
	const appCtx: MockAppContext = createMockApp({
		frontmatter: options?.frontmatter,
		vaultFiles: options?.vaultFiles,
	});
	const settingsStore = createMockSettingsStore();
	const view = new StaticSampleView(
		createMockController(),
		parentEl,
		settingsStore,
	);
	view.app = appCtx.app;
	view.config = createMockConfig(options?.configValues);
	view.data = createMockQueryResult(options?.groups ?? []);

	return {
		view,
		parentEl,
		appCtx,
		settingsStore,
	};
}

describe("StaticSampleView", () => {
	const mountedContainers: HTMLElement[] = [];

	afterEach(() => {
		while (mountedContainers.length > 0) {
			const container = mountedContainers.pop();
			if (container) {
				render(null, container);
			}
		}
		vi.restoreAllMocks();
	});

	it('has type "static-sample-view"', () => {
		const { view } = createView();
		expect(StaticSampleViewType).toBe("static-sample-view");
		expect(view.type).toBe("static-sample-view");
	});

	it("onload() mounts StaticViewApp inside containerEl", () => {
		const { view, parentEl } = createView();
		const container = parentEl.querySelector(
			".bases-example-view-container",
		) as HTMLElement | null;
		expect(container).not.toBeNull();
		if (container) {
			mountedContainers.push(container);
		}

		view.onload();

		const listGroup = container?.querySelector(".bases-list-group");
		expect(listGroup).not.toBeNull();
		expect(
			container?.querySelector(".bases-list-group-header"),
		).not.toBeNull();
		// StaticViewApp renders Header without onShuffle, so no Shuffle button
		const buttons = Array.from(container?.querySelectorAll("button") ?? []);
		expect(
			buttons.find((btn) => btn.textContent?.includes("Shuffle")),
		).toBeUndefined();
	});

	it("onDataUpdated() maps all entries in group order, resolves hints and scores, and updates staticItemsSignal.value", async () => {
		const imageFile = createMockFile("images/static.png");
		const file1 = createMockFile("notes/first.md");
		const file2 = createMockFile("notes/second.md");
		const file3 = createMockFile("notes/third.md");

		const entries = [
			createMockEntry(file1, {
				"note.title": "First",
				"note.image": "images/static.png",
				"note.extra": "null",
			}),
			createMockEntry(file2, {
				"note.title": "Second",
				"note.image": "images/missing.png",
				"note.extra": "extra-2",
			}),
			createMockEntry(file3, {
				"note.title": "Third",
				"note.image": "null",
			}),
		];

		const { view } = createView({
			frontmatter: {
				"notes/first.md": { score: 15 },
				"notes/second.md": {},
				"notes/third.md": { score: 90 },
			},
			vaultFiles: {
				"images/static.png": imageFile,
			},
			configValues: {
				hint1: "note.title",
				hint2: "note.image",
				hint3: "note.extra",
				count: "1",
			},
			groups: [entries],
		});

		await view.onDataUpdated();

		expect(staticItemsSignal.value).toEqual([
			{
				file: file1,
				hint1: "First",
				hint2: "app://local/images/static.png",
				hint3: undefined,
				score: 15,
			},
			{
				file: file2,
				hint1: "Second",
				hint2: "images/missing.png",
				hint3: "extra-2",
				score: 0,
			},
			{
				file: file3,
				hint1: "Third",
				hint2: undefined,
				hint3: undefined,
				score: 90,
			},
		]);
	});

	it("onChangeScore() updates frontmatter score and only the targeted item in staticItemsSignal.value", async () => {
		const file1 = createMockFile("first.md");
		const file2 = createMockFile("second.md");
		const entries = [
			createMockEntry(file1, { "note.title": "First" }),
			createMockEntry(file2, { "note.title": "Second" }),
		];

		const { view, parentEl, appCtx } = createView({
			frontmatter: {
				"first.md": { score: 20 },
				"second.md": { score: 60 },
			},
			configValues: {
				hint1: "note.title",
			},
			groups: [entries],
		});
		const container = parentEl.querySelector(
			".bases-example-view-container",
		) as HTMLElement;
		mountedContainers.push(container);

		view.onload();
		await view.onDataUpdated();

		const cards = container.querySelectorAll(".custom_view_card");
		expect(cards).toHaveLength(2);

		// Click -1 button (index 1) on the second card
		const secondCardButtons = cards[1].querySelectorAll(
			".base-list-score-adjust-button",
		);
		const minusOneButton = secondCardButtons[1] as HTMLButtonElement;
		minusOneButton.click();

		await vi.waitFor(() => {
			expect(staticItemsSignal.value[1].score).toBe(59);
		});

		expect(appCtx.processFrontMatter).toHaveBeenCalledWith(
			file2,
			expect.any(Function),
		);
		expect(appCtx.frontmatterByPath.get("second.md")?.score).toBe(59);
		expect(appCtx.frontmatterByPath.get("first.md")?.score).toBe(20);
		expect(staticItemsSignal.value[0]).toEqual({
			file: file1,
			hint1: "First",
			hint2: undefined,
			hint3: undefined,
			score: 20,
		});
	});

	it("current-behavior quirk: multiple groupedData groups overwrite staticItemsSignal.value so last group wins", async () => {
		// Current implementation assigns `staticItemsSignal.value = items` inside
		// the `for (const group of this.data.groupedData)` loop, so each group
		// overwrites the previous group's items and only the last group remains.
		const group1File = createMockFile("group1.md");
		const group2File = createMockFile("group2.md");

		const { view } = createView({
			frontmatter: {
				"group1.md": { score: 11 },
				"group2.md": { score: 22 },
			},
			configValues: {
				hint1: "note.title",
			},
			groups: [
				[createMockEntry(group1File, { "note.title": "Group 1" })],
				[createMockEntry(group2File, { "note.title": "Group 2" })],
			],
		});

		await view.onDataUpdated();

		expect(staticItemsSignal.value).toEqual([
			{
				file: group2File,
				hint1: "Group 2",
				hint2: undefined,
				hint3: undefined,
				score: 22,
			},
		]);
	});

	it("current-behavior quirk: empty groupedData ([]) leaves prior staticItemsSignal.value items intact", async () => {
		// Current implementation iterates `this.data.groupedData` without clearing
		// `staticItemsSignal.value` beforehand, so an empty `groupedData` array
		// leaves previously populated items in the signal untouched.
		const existingFile = createMockFile("existing.md");
		const { view } = createView({
			frontmatter: {
				"existing.md": { score: 42 },
			},
			configValues: {
				hint1: "note.title",
			},
			groups: [[createMockEntry(existingFile, { "note.title": "Existing" })]],
		});

		await view.onDataUpdated();
		expect(staticItemsSignal.value).toHaveLength(1);

		view.data = createMockQueryResult([]);
		await view.onDataUpdated();

		expect(staticItemsSignal.value).toEqual([
			{
				file: existingFile,
				hint1: "Existing",
				hint2: undefined,
				hint3: undefined,
				score: 42,
			},
		]);
	});
});
