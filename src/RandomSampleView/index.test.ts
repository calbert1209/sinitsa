import type { Signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "preact";
import { TFile } from "obsidian";
import { RandomSampleView, RandomSampleViewType } from "./index";
import type { Item } from "../store";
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

function getItems(view: RandomSampleView): Item[] {
	return (view as unknown as { itemsSignal: Signal<Item[]> }).itemsSignal.value;
}

function getContainer(parentEl: HTMLElement): HTMLElement {
	const container = parentEl.querySelector(
		".sinitsa-view-container",
	) as HTMLElement | null;
	if (!container) {
		throw new Error("Expected .sinitsa-view-container to exist");
	}
	return container;
}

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
		container: getContainer(parentEl),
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

	it("onload() mounts RandomViewApp inside .sinitsa-view-container with .sinitsa-list and Shuffle button", () => {
		const { view, container } = createView();
		mountedContainers.push(container);

		view.onload();

		const listGroup = container.querySelector(".sinitsa-list");
		expect(listGroup).not.toBeNull();

		const buttons = Array.from(container.querySelectorAll("button"));
		const shuffleButton = buttons.find((btn) =>
			btn.textContent?.includes("Shuffle"),
		);
		expect(shuffleButton).toBeDefined();
	});

	it("onDataUpdated() samples min(count, entries.length) deterministic items using settings.seed, resolves hints, reads scores, and renders cards", async () => {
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
		const { view, container } = createView({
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
		mountedContainers.push(container);
		view.onload();

		await view.onDataUpdated();

		const expectedIndices = generateIndices(seed, 2, allEntries.length);
		const expectedFiles = expectedIndices.map((idx) => allEntries[idx].file);

		expect(getItems(view)).toHaveLength(2);
		expect(getItems(view).map((item) => item.file)).toEqual(expectedFiles);
		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(2);

		// Verify determinism on repeated call with same seed
		const firstRun = getItems(view).map((item) => ({ ...item }));
		await view.onDataUpdated();
		expect(getItems(view)).toEqual(firstRun);

		// Verify count > entries.length clamps to entries.length and resolves all hint variants
		view.config = createMockConfig({
			hint1: "note.title",
			hint2: "note.image",
			hint3: "note.extra",
			count: "10",
		});
		await view.onDataUpdated();

		const clampedIndices = generateIndices(seed, 4, allEntries.length);
		expect(getItems(view)).toHaveLength(4);

		const itemByPath = new Map(
			getItems(view).map((item) => [item.file.path, item]),
		);

		expect(itemByPath.get("notes/one.md")).toEqual({
			file: file1,
			slides: [
				{ label: "note.title", content: { kind: "text", text: "One" } },
				{
					label: "note.image",
					content: {
						kind: "image",
						src: "app://local/images/bird.png",
						alt: "note.image",
					},
				},
			],
			score: 10,
		});
		expect(itemByPath.get("notes/two.md")).toEqual({
			file: file2,
			slides: [
				{ label: "note.title", content: { kind: "text", text: "Two" } },
				{
					label: "note.image",
					content: {
						kind: "missing-image",
						path: "images/missing.png",
					},
				},
				{ label: "note.extra", content: { kind: "text", text: "detail-2" } },
			],
			score: 25,
		});
		expect(itemByPath.get("notes/three.md")).toEqual({
			file: file3,
			slides: [
				{ label: "note.title", content: { kind: "text", text: "Three" } },
				{ label: "note.extra", content: { kind: "text", text: "detail-3" } },
			],
			score: 0,
		});
		expect(itemByPath.get("notes/four.md")).toEqual({
			file: file4,
			slides: [
				{ label: "note.title", content: { kind: "text", text: "Four" } },
				{
					label: "note.image",
					content: {
						kind: "image",
						src: "app://local/images/bird.png",
						alt: "note.image",
					},
				},
				{ label: "note.extra", content: { kind: "text", text: "detail-4" } },
			],
			score: 80,
		});
		expect(getItems(view).map((item) => item.file)).toEqual(
			clampedIndices.map((idx) => allEntries[idx].file),
		);

		const cards = Array.from(container.querySelectorAll(".sinitsa-card"));
		expect(cards).toHaveLength(4);
		expect(
			cards.map((card) =>
				card.querySelector(".sinitsa-slide-text")?.textContent,
			),
		).toEqual(
			getItems(view).map((item) => {
				const first = item.slides[0]?.content;
				return first?.kind === "text" ? first.text : undefined;
			}),
		);
		expect(
			cards.map((card) =>
				card.querySelector(".sinitsa-score-value")?.textContent,
			),
		).toEqual(getItems(view).map((item) => String(item.score)));

		// Advance the carousel on the note-one card to verify resolved vault image rendering
		const oneIndex = getItems(view).findIndex(
			(item) => item.file.path === "notes/one.md",
		);
		const nextBtn = cards[oneIndex].querySelectorAll(
			".sinitsa-nav-button",
		)[1] as HTMLButtonElement;
		nextBtn.click();
		await vi.waitFor(() => {
			const img = cards[oneIndex].querySelector(
				"img.sinitsa-slide-image",
			) as HTMLImageElement | null;
			expect(img).not.toBeNull();
			expect(img?.getAttribute("src")).toBe("app://local/images/bird.png");
		});
	});

	it('onShuffle() updates config.set("seed", Date.now()) leaving settings.seed intact, and refreshes items', async () => {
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

		const { view, container, settingsStore } = createView({
			seed: 1977,
			configValues: {
				hint1: "note.title",
				count: "3",
			},
			groups: [entries],
		});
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

		expect(view.config.set).toHaveBeenCalledWith("seed", newSeed);
		expect(settingsStore.settings.seed).toBe(1977);

		const expectedIndices = generateIndices(newSeed, 3, entries.length);
		await vi.waitFor(() => {
			expect(getItems(view).map((item) => item.file)).toEqual(
				expectedIndices.map((idx) => entries[idx].file),
			);
			const renderedTitles = Array.from(
				container.querySelectorAll(".sinitsa-slide-text"),
			).map((el) => el.textContent);
			expect(renderedTitles).toEqual(
				expectedIndices.map((idx) => `Note ${idx}`),
			);
		});
	});

	it("onShuffle() catches and logs rejected onDataUpdated() without unhandled rejection", async () => {
		const entries = [
			createMockEntry(createMockFile("a.md"), { "note.title": "A" }),
			createMockEntry(createMockFile("b.md"), { "note.title": "B" }),
			createMockEntry(createMockFile("c.md"), { "note.title": "C" }),
		];
		const { view, container } = createView({
			seed: 1977,
			configValues: {
				hint1: "note.title",
				count: "2",
			},
			groups: [entries],
		});
		mountedContainers.push(container);

		const updateError = new Error("update failed");
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});

		view.onload();
		await view.onDataUpdated();

		vi.spyOn(view, "onDataUpdated").mockRejectedValueOnce(updateError);
		vi.spyOn(Date, "now").mockReturnValue(88888);

		const shuffleBtn = Array.from(container.querySelectorAll("button")).find(
			(btn) => btn.textContent?.includes("Shuffle"),
		);
		shuffleBtn?.click();

		await vi.waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith(updateError);
		});
	});

	it("onChangeScore() calls changeScore and updates only the targeted item's score in itemsSignal and rendered DOM", async () => {
		const file1 = createMockFile("one.md");
		const file2 = createMockFile("two.md");
		const entries = [
			createMockEntry(file1, { "note.title": "One" }),
			createMockEntry(file2, { "note.title": "Two" }),
		];

		const { view, container, appCtx } = createView({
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
		mountedContainers.push(container);

		const changeScoreSpy = vi.spyOn(
			view as unknown as {
				changeScore: (file: TFile, delta: number) => Promise<number>;
			},
			"changeScore",
		);

		view.onload();
		await view.onDataUpdated();

		const initialItems = getItems(view).map((item) => ({ ...item }));
		const cards = container.querySelectorAll(".sinitsa-card");
		expect(cards).toHaveLength(2);

		// ScoreControl buttons in order: -5, -1, +1, +5
		const firstCardButtons = cards[0].querySelectorAll(
			".sinitsa-score-button",
		);
		const plusFiveButton = firstCardButtons[3] as HTMLButtonElement;
		plusFiveButton.click();

		const targetItem = initialItems[0];
		const untouchedItem = initialItems[1];

		await vi.waitFor(() => {
			expect(changeScoreSpy).toHaveBeenCalledWith(targetItem.file, 5);
			expect(getItems(view)[0].score).toBe(targetItem.score + 5);
			expect(
				cards[0].querySelector(".sinitsa-score-value")?.textContent,
			).toBe(String(targetItem.score + 5));
		});

		expect(getItems(view)[1]).toEqual(untouchedItem);
		expect(cards[1].querySelector(".sinitsa-score-value")?.textContent).toBe(
			String(untouchedItem.score),
		);
		expect(appCtx.frontmatterByPath.get(targetItem.file.path)?.score).toBe(
			targetItem.score + 5,
		);
		expect(appCtx.frontmatterByPath.get(untouchedItem.file.path)?.score).toBe(
			untouchedItem.score,
		);
	});

	it("flattens multiple groupedData groups into one sample pool", async () => {
		const group1File = createMockFile("group1.md");
		const group2File = createMockFile("group2.md");
		const group1Entry = createMockEntry(group1File, { "note.title": "Group 1" });
		const group2Entry = createMockEntry(group2File, { "note.title": "Group 2" });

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
			groups: [[group1Entry], [group2Entry]],
		});

		await view.onDataUpdated();

		const expectedIndices = generateIndices(1977, 2, 2);
		const expectedItems = [
			{
				file: group1File,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Group 1" } },
				],
				score: 12,
			},
			{
				file: group2File,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Group 2" } },
				],
				score: 34,
			},
		];
		expect(getItems(view)).toEqual(
			expectedIndices.map((idx) => expectedItems[idx]),
		);
	});

	it("clears items and rendered cards when groupedData is empty", async () => {
		const existingFile = createMockFile("existing.md");
		const { view, container } = createView({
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
		mountedContainers.push(container);
		view.onload();

		await view.onDataUpdated();
		expect(getItems(view)).toHaveLength(1);
		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(1);

		view.data = createMockQueryResult([]);
		await view.onDataUpdated();

		expect(getItems(view)).toEqual([]);
		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(0);
	});

	it("keeps items and score updates completely independent across two mounted RandomSampleView instances", async () => {
		const fileA = createMockFile("a.md");
		const fileB = createMockFile("b.md");

		const viewA = createView({
			seed: 1977,
			frontmatter: { "a.md": { score: 10 } },
			configValues: { hint1: "note.title", count: "1" },
			groups: [[createMockEntry(fileA, { "note.title": "Alpha" })]],
		});
		const viewB = createView({
			seed: 2025,
			frontmatter: { "b.md": { score: 70 } },
			configValues: { hint1: "note.title", count: "1" },
			groups: [[createMockEntry(fileB, { "note.title": "Beta" })]],
		});

		mountedContainers.push(viewA.container, viewB.container);
		viewA.view.onload();
		viewB.view.onload();

		await viewA.view.onDataUpdated();
		await viewB.view.onDataUpdated();

		expect(
			viewA.container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Alpha");
		expect(
			viewB.container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Beta");
		expect(
			viewA.container.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("10");
		expect(
			viewB.container.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("70");

		// Adjust score (+5) in viewA only
		const plusFiveA = viewA.container.querySelectorAll(
			".sinitsa-score-button",
		)[3] as HTMLButtonElement;
		plusFiveA.click();

		await vi.waitFor(() => {
			expect(
				viewA.container.querySelector(".sinitsa-score-value")?.textContent,
			).toBe("15");
		});

		expect(getItems(viewA.view)).toEqual([
			{
				file: fileA,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Alpha" } },
				],
				score: 15,
			},
		]);
		expect(getItems(viewB.view)).toEqual([
			{
				file: fileB,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Beta" } },
				],
				score: 70,
			},
		]);
		expect(
			viewB.container.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("70");
	});

	it("onunload() unmounts Preact cleanly and empties containerEl", async () => {
		const file = createMockFile("note.md");
		const { view, container } = createView({
			configValues: { hint1: "note.title", count: "1" },
			groups: [[createMockEntry(file, { "note.title": "Hello" })]],
		});
		mountedContainers.push(container);

		view.onload();
		await view.onDataUpdated();
		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(1);
		expect(container.innerHTML).not.toBe("");

		view.onunload();

		expect(container.innerHTML).toBe("");
	});

	it("ignores stale slower onDataUpdated() runs when a newer update finishes first", async () => {
		const staleFile = createMockFile("stale.md");
		const freshFile = createMockFile("fresh.md");

		const { view, container } = createView({
			frontmatter: {
				"stale.md": { score: 11 },
				"fresh.md": { score: 99 },
			},
			configValues: { hint1: "note.title", count: "1" },
			groups: [[createMockEntry(staleFile, { "note.title": "Stale" })]],
		});
		mountedContainers.push(container);
		view.onload();

		let resolveStaleScore!: (value: number) => void;
		const staleScorePromise = new Promise<number>((resolve) => {
			resolveStaleScore = resolve;
		});

		vi.spyOn(
			view as unknown as { getScore: (file: TFile) => Promise<number> },
			"getScore",
		)
			.mockImplementationOnce(() => staleScorePromise)
			.mockImplementationOnce(async () => 99);

		const staleUpdate = view.onDataUpdated();

		view.data = createMockQueryResult([
			[createMockEntry(freshFile, { "note.title": "Fresh" })],
		]);
		const freshUpdate = view.onDataUpdated();

		await freshUpdate;
		expect(getItems(view)).toEqual([
			{
				file: freshFile,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Fresh" } },
				],
				score: 99,
			},
		]);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Fresh");

		resolveStaleScore(11);
		await staleUpdate;

		expect(getItems(view)).toEqual([
			{
				file: freshFile,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Fresh" } },
				],
				score: 99,
			},
		]);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Fresh");
		expect(
			container.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("99");
	});

	it("shows sample context, disables Shuffle when shown >= total, and renders empty state when total === 0", async () => {
		const entries = [
			createMockEntry(createMockFile("a.md"), { "note.title": "A" }),
			createMockEntry(createMockFile("b.md"), { "note.title": "B" }),
		];
		const { view, container } = createView({
			seed: 100,
			configValues: { hint1: "note.title", count: "1" },
			groups: [entries],
		});
		mountedContainers.push(container);
		view.onload();

		expect(container.querySelector(".sinitsa-empty-state")?.textContent).toBe(
			"No items match this base's filters.",
		);
		const shuffleBtn = container.querySelector(
			"button.sinitsa-shuffle-button",
		) as HTMLButtonElement;
		expect(shuffleBtn.disabled).toBe(true);

		await view.onDataUpdated();
		expect(
			container.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 1 of 2");
		expect(shuffleBtn.disabled).toBe(false);

		view.config = createMockConfig({ hint1: "note.title", count: "5" });
		await view.onDataUpdated();
		expect(
			container.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 2 of 2");
		expect(shuffleBtn.disabled).toBe(true);
		expect(shuffleBtn.getAttribute("title")).toBe("All items shown");
	});

	it("renders rich Bases Value slides via value.renderTo(el, app.renderContext)", async () => {
		const file = createMockFile("notes/rich.md");
		const renderTo = vi.fn((el: HTMLElement) => {
			const link = document.createElement("a");
			link.className = "internal-link";
			link.textContent = "Linked Note";
			el.appendChild(link);
		});
		const richEntry = {
			file,
			getValue: vi.fn(() => ({
				toString: () => "[[Linked Note]]",
				renderTo,
			})),
		} as unknown as ReturnType<typeof createMockEntry>;

		const { view, container, appCtx } = createView({
			seed: 1,
			configValues: { hint1: "note.ref", count: "1" },
			groups: [[richEntry]],
		});
		mountedContainers.push(container);
		view.onload();

		await view.onDataUpdated();

		expect(getItems(view)[0].slides[0].content.kind).toBe("rich");
		await vi.waitFor(() => {
			expect(renderTo).toHaveBeenCalledTimes(1);
			const el = container.querySelector(".sinitsa-slide-text");
			expect(renderTo).toHaveBeenCalledWith(el, appCtx.app.renderContext);
			expect(el?.querySelector("a.internal-link")?.textContent).toBe(
				"Linked Note",
			);
		});
	});
});
