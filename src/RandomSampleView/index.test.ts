import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "preact";
import { TFile } from "obsidian";
import { RandomSampleView, RandomSampleViewType } from "./index";
import { randomItemsSignal } from "../store";
import { generateIndices } from "../randomIndices";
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
	seed?: number;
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
	const settingsStore = createMockSettingsStore(options?.seed ?? 1977);
	const view = new RandomSampleView(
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

describe("RandomSampleView", () => {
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

	it('has type "random-sample-view"', () => {
		const { view } = createView();
		expect(RandomSampleViewType).toBe("random-sample-view");
		expect(view.type).toBe("random-sample-view");
	});

	it("onload() mounts RandomViewApp inside containerEl with .bases-list-group and Shuffle button", () => {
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

		const buttons = Array.from(container?.querySelectorAll("button") ?? []);
		const shuffleButton = buttons.find((btn) =>
			btn.textContent?.includes("Shuffle"),
		);
		expect(shuffleButton).toBeDefined();
	});

	it("onDataUpdated() samples min(count, entries.length) deterministic items using settings.seed, resolves hints, and reads scores", async () => {
		const imageFile = createMockFile("images/bird.png");
		const file1 = createMockFile("notes/one.md");
		const file2 = createMockFile("notes/two.md");
		const file3 = createMockFile("notes/three.md");
		const file4 = createMockFile("notes/four.md");

		const allEntries = [
			createMockEntry(file1, {
				"note.title": "One",
				"note.image": "images/bird.png",
				"note.extra": "null",
			}),
			createMockEntry(file2, {
				"note.title": "Two",
				"note.image": "images/missing.png",
				"note.extra": "detail-2",
			}),
			createMockEntry(file3, {
				"note.title": "Three",
				"note.image": "null",
				"note.extra": "detail-3",
			}),
			createMockEntry(file4, {
				"note.title": "Four",
				"note.image": "images/bird.png",
				"note.extra": "detail-4",
			}),
		];

		const seed = 1977;
		const { view } = createView({
			seed,
			frontmatter: {
				"notes/one.md": { score: 10 },
				"notes/two.md": { score: 25 },
				"notes/three.md": {},
				"notes/four.md": { score: 80 },
			},
			vaultFiles: {
				"images/bird.png": imageFile,
			},
			configValues: {
				hint1: "note.title",
				hint2: "note.image",
				hint3: "note.extra",
				count: "2",
			},
			groups: [allEntries],
		});

		await view.onDataUpdated();

		const expectedIndices = generateIndices(seed, 2, allEntries.length);
		const expectedFiles = expectedIndices.map((idx) => allEntries[idx].file);

		expect(randomItemsSignal.value).toHaveLength(2);
		expect(randomItemsSignal.value.map((item) => item.file)).toEqual(
			expectedFiles,
		);

		// Verify determinism on repeated call with same seed
		const firstRun = randomItemsSignal.value.map((item) => ({ ...item }));
		await view.onDataUpdated();
		expect(randomItemsSignal.value).toEqual(firstRun);

		// Verify count > entries.length clamps to entries.length and resolves all hint variants
		view.config = createMockConfig({
			hint1: "note.title",
			hint2: "note.image",
			hint3: "note.extra",
			count: "10",
		});
		await view.onDataUpdated();

		const clampedIndices = generateIndices(seed, 4, allEntries.length);
		expect(randomItemsSignal.value).toHaveLength(4);

		const itemByPath = new Map(
			randomItemsSignal.value.map((item) => [item.file.path, item]),
		);

		expect(itemByPath.get("notes/one.md")).toEqual({
			file: file1,
			hint1: "One",
			hint2: "app://local/images/bird.png",
			hint3: undefined,
			score: 10,
		});
		expect(itemByPath.get("notes/two.md")).toEqual({
			file: file2,
			hint1: "Two",
			hint2: "images/missing.png",
			hint3: "detail-2",
			score: 25,
		});
		expect(itemByPath.get("notes/three.md")).toEqual({
			file: file3,
			hint1: "Three",
			hint2: undefined,
			hint3: "detail-3",
			score: 0,
		});
		expect(itemByPath.get("notes/four.md")).toEqual({
			file: file4,
			hint1: "Four",
			hint2: "app://local/images/bird.png",
			hint3: "detail-4",
			score: 80,
		});
		expect(randomItemsSignal.value.map((item) => item.file)).toEqual(
			clampedIndices.map((idx) => allEntries[idx].file),
		);
	});

	it("onShuffle() updates settings.seed via Date.now(), calls saveSettings(), and refreshes randomItemsSignal.value", async () => {
		const files = [
			createMockFile("a.md"),
			createMockFile("b.md"),
			createMockFile("c.md"),
			createMockFile("d.md"),
			createMockFile("e.md"),
		];
		const entries = files.map((file, idx) =>
			createMockEntry(file, { "note.title": `Note ${idx}` }),
		);

		const { view, parentEl, settingsStore } = createView({
			seed: 1977,
			configValues: {
				hint1: "note.title",
				count: "3",
			},
			groups: [entries],
		});
		const container = parentEl.querySelector(
			".bases-example-view-container",
		) as HTMLElement;
		mountedContainers.push(container);

		view.onload();
		await view.onDataUpdated();

		const newSeed = 54321;
		vi.spyOn(Date, "now").mockReturnValue(newSeed);

		const shuffleBtn = Array.from(container.querySelectorAll("button")).find(
			(btn) => btn.textContent?.includes("Shuffle"),
		);
		expect(shuffleBtn).toBeDefined();

		shuffleBtn?.click();

		expect(settingsStore.settings.seed).toBe(newSeed);
		expect(settingsStore.saveSettings).toHaveBeenCalledTimes(1);

		const expectedIndices = generateIndices(newSeed, 3, entries.length);
		await vi.waitFor(() => {
			expect(randomItemsSignal.value.map((item) => item.file)).toEqual(
				expectedIndices.map((idx) => entries[idx].file),
			);
		});
	});

	it("onShuffle() catches and logs rejected saveSettings() without unhandled rejection and still refreshes items", async () => {
		const files = [
			createMockFile("a.md"),
			createMockFile("b.md"),
			createMockFile("c.md"),
		];
		const entries = files.map((file, idx) =>
			createMockEntry(file, { "note.title": `Note ${idx}` }),
		);

		const { view, parentEl, settingsStore } = createView({
			seed: 1977,
			configValues: {
				hint1: "note.title",
				count: "2",
			},
			groups: [entries],
		});
		const container = parentEl.querySelector(
			".bases-example-view-container",
		) as HTMLElement;
		mountedContainers.push(container);

		const saveError = new Error("disk full");
		settingsStore.saveSettings = vi.fn(async () => {
			throw saveError;
		});
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});

		view.onload();
		await view.onDataUpdated();

		const nextSeed = 77777;
		vi.spyOn(Date, "now").mockReturnValue(nextSeed);

		const shuffleBtn = Array.from(container.querySelectorAll("button")).find(
			(btn) => btn.textContent?.includes("Shuffle"),
		);
		shuffleBtn?.click();

		await vi.waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith(saveError);
		});

		const expectedIndices = generateIndices(nextSeed, 2, entries.length);
		await vi.waitFor(() => {
			expect(randomItemsSignal.value.map((item) => item.file)).toEqual(
				expectedIndices.map((idx) => entries[idx].file),
			);
		});
	});

	it("onChangeScore() calls changeScore and updates only the targeted item's score in randomItemsSignal.value", async () => {
		const file1 = createMockFile("one.md");
		const file2 = createMockFile("two.md");
		const entries = [
			createMockEntry(file1, { "note.title": "One" }),
			createMockEntry(file2, { "note.title": "Two" }),
		];

		const { view, parentEl, appCtx } = createView({
			seed: 1977,
			frontmatter: {
				"one.md": { score: 10 },
				"two.md": { score: 40 },
			},
			configValues: {
				hint1: "note.title",
				count: "2",
			},
			groups: [entries],
		});
		const container = parentEl.querySelector(
			".bases-example-view-container",
		) as HTMLElement;
		mountedContainers.push(container);

		const changeScoreSpy = vi.spyOn(
			view as unknown as {
				changeScore: (file: TFile, delta: number) => Promise<number>;
			},
			"changeScore",
		);

		view.onload();
		await view.onDataUpdated();

		const initialItems = randomItemsSignal.value.map((item) => ({ ...item }));
		const cards = container.querySelectorAll(".custom_view_card");
		expect(cards).toHaveLength(2);

		// ScoreControl buttons in order: -5, -1, +1, +5
		const firstCardButtons = cards[0].querySelectorAll(
			".base-list-score-adjust-button",
		);
		const plusFiveButton = firstCardButtons[3] as HTMLButtonElement;
		plusFiveButton.click();

		const targetItem = initialItems[0];
		const untouchedItem = initialItems[1];

		await vi.waitFor(() => {
			expect(changeScoreSpy).toHaveBeenCalledWith(targetItem.file, 5);
			expect(randomItemsSignal.value[0].score).toBe(targetItem.score + 5);
		});

		expect(randomItemsSignal.value[1]).toEqual(untouchedItem);
		expect(appCtx.frontmatterByPath.get(targetItem.file.path)?.score).toBe(
			targetItem.score + 5,
		);
		expect(appCtx.frontmatterByPath.get(untouchedItem.file.path)?.score).toBe(
			untouchedItem.score,
		);
	});

	it("current-behavior quirk: multiple groupedData groups overwrite randomItemsSignal.value so last group wins", async () => {
		// Current implementation assigns `randomItemsSignal.value = items` inside
		// the `for (const group of this.data.groupedData)` loop, so each group
		// overwrites the previous group's items and only the last group survives.
		const group1File = createMockFile("group1.md");
		const group2File = createMockFile("group2.md");

		const { view } = createView({
			seed: 1977,
			frontmatter: {
				"group1.md": { score: 12 },
				"group2.md": { score: 34 },
			},
			configValues: {
				hint1: "note.title",
				count: "5",
			},
			groups: [
				[createMockEntry(group1File, { "note.title": "Group 1" })],
				[createMockEntry(group2File, { "note.title": "Group 2" })],
			],
		});

		await view.onDataUpdated();

		expect(randomItemsSignal.value).toEqual([
			{
				file: group2File,
				hint1: "Group 2",
				hint2: undefined,
				hint3: undefined,
				score: 34,
			},
		]);
	});

	it("current-behavior quirk: empty groupedData ([]) leaves prior randomItemsSignal.value items intact", async () => {
		// Current implementation iterates `this.data.groupedData` without clearing
		// `randomItemsSignal.value` beforehand, so an empty `groupedData` array
		// leaves previously populated items in the signal untouched.
		const existingFile = createMockFile("existing.md");
		const { view } = createView({
			seed: 1977,
			frontmatter: {
				"existing.md": { score: 50 },
			},
			configValues: {
				hint1: "note.title",
				count: "5",
			},
			groups: [[createMockEntry(existingFile, { "note.title": "Existing" })]],
		});

		await view.onDataUpdated();
		expect(randomItemsSignal.value).toHaveLength(1);

		view.data = createMockQueryResult([]);
		await view.onDataUpdated();

		expect(randomItemsSignal.value).toEqual([
			{
				file: existingFile,
				hint1: "Existing",
				hint2: undefined,
				hint3: undefined,
				score: 50,
			},
		]);
	});
});
