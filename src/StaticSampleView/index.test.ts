import type { Signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "preact";
import { TFile } from "obsidian";
import { StaticSampleView, StaticSampleViewType } from "./index";
import type { Item } from "../store";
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

function getItems(view: StaticSampleView): Item[] {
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
		container: getContainer(parentEl),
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

	it("onload() mounts StaticViewApp inside .sinitsa-view-container", () => {
		const { view, container } = createView();
		mountedContainers.push(container);

		view.onload();

		const listGroup = container.querySelector(".sinitsa-list");
		expect(listGroup).not.toBeNull();
		expect(container.querySelector(".sinitsa-header")).toBeNull();
		// StaticViewApp renders Header without onShuffle, so no Shuffle button
		const buttons = Array.from(container.querySelectorAll("button"));
		expect(
			buttons.find((btn) => btn.textContent?.includes("Shuffle")),
		).toBeUndefined();
	});

	it("onDataUpdated() maps all entries in group order, resolves hints and scores, and renders cards", async () => {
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

		const { view, container } = createView({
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
		mountedContainers.push(container);
		view.onload();

		await view.onDataUpdated();

		expect(getItems(view)).toEqual([
			{
				file: file1,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "First" } },
					{
						label: "note.image",
						content: {
							kind: "image",
							src: "app://local/images/static.png",
							alt: "note.image",
						},
					},
				],
				score: 15,
			},
			{
				file: file2,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Second" } },
					{
						label: "note.image",
						content: {
							kind: "missing-image",
							path: "images/missing.png",
						},
					},
					{ label: "note.extra", content: { kind: "text", text: "extra-2" } },
				],
				score: 0,
			},
			{
				file: file3,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Third" } },
				],
				score: 90,
			},
		]);

		const cards = Array.from(container.querySelectorAll(".sinitsa-card"));
		expect(cards).toHaveLength(3);
		expect(
			cards.map((card) =>
				card.querySelector(".sinitsa-slide-text")?.textContent,
			),
		).toEqual(["First", "Second", "Third"]);
		expect(
			cards.map((card) =>
				card.querySelector(".sinitsa-score-value")?.textContent,
			),
		).toEqual(["15", "0", "90"]);

		// Advance the carousel on the first card to verify resolved vault image rendering
		const nextBtn = cards[0].querySelectorAll(
			".sinitsa-nav-button",
		)[1] as HTMLButtonElement;
		nextBtn.click();
		await vi.waitFor(() => {
			const img = cards[0].querySelector(
				"img.sinitsa-slide-image",
			) as HTMLImageElement | null;
			expect(img).not.toBeNull();
			expect(img?.getAttribute("src")).toBe("app://local/images/static.png");
		});
	});

	it("onChangeScore() updates frontmatter score and only the targeted item in itemsSignal and rendered DOM", async () => {
		const file1 = createMockFile("first.md");
		const file2 = createMockFile("second.md");
		const entries = [
			createMockEntry(file1, { "note.title": "First" }),
			createMockEntry(file2, { "note.title": "Second" }),
		];

		const { view, container, appCtx } = createView({
			frontmatter: {
				"first.md": { score: 20 },
				"second.md": { score: 60 },
			},
			configValues: {
				hint1: "note.title",
			},
			groups: [entries],
		});
		mountedContainers.push(container);

		view.onload();
		await view.onDataUpdated();

		const cards = container.querySelectorAll(".sinitsa-card");
		expect(cards).toHaveLength(2);

		// Click -1 button (index 1) on the second card
		const secondCardButtons = cards[1].querySelectorAll(
			".sinitsa-score-button",
		);
		const minusOneButton = secondCardButtons[1] as HTMLButtonElement;
		minusOneButton.click();

		await vi.waitFor(() => {
			expect(getItems(view)[1].score).toBe(59);
			expect(
				cards[1].querySelector(".sinitsa-score-value")?.textContent,
			).toBe("59");
		});

		expect(appCtx.processFrontMatter).toHaveBeenCalledWith(
			file2,
			expect.any(Function),
		);
		expect(appCtx.frontmatterByPath.get("second.md")?.score).toBe(59);
		expect(appCtx.frontmatterByPath.get("first.md")?.score).toBe(20);
		expect(cards[0].querySelector(".sinitsa-score-value")?.textContent).toBe(
			"20",
		);
		expect(getItems(view)[0]).toEqual({
			file: file1,
			slides: [
				{ label: "note.title", content: { kind: "text", text: "First" } },
			],
			score: 20,
		});
	});

	it("flattens multiple groupedData groups in order", async () => {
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

		expect(getItems(view)).toEqual([
			{
				file: group1File,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Group 1" } },
				],
				score: 11,
			},
			{
				file: group2File,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Group 2" } },
				],
				score: 22,
			},
		]);
	});

	it("clears items and rendered cards when groupedData is empty", async () => {
		const existingFile = createMockFile("existing.md");
		const { view, container } = createView({
			frontmatter: {
				"existing.md": { score: 42 },
			},
			configValues: {
				hint1: "note.title",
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

	it("keeps items and score updates completely independent across two mounted StaticSampleView instances", async () => {
		const fileA = createMockFile("a.md");
		const fileB = createMockFile("b.md");

		const viewA = createView({
			frontmatter: { "a.md": { score: 10 } },
			configValues: { hint1: "note.title" },
			groups: [[createMockEntry(fileA, { "note.title": "Static A" })]],
		});
		const viewB = createView({
			frontmatter: { "b.md": { score: 70 } },
			configValues: { hint1: "note.title" },
			groups: [[createMockEntry(fileB, { "note.title": "Static B" })]],
		});

		mountedContainers.push(viewA.container, viewB.container);
		viewA.view.onload();
		viewB.view.onload();

		await viewA.view.onDataUpdated();
		await viewB.view.onDataUpdated();

		expect(
			viewA.container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Static A");
		expect(
			viewB.container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Static B");

		// Click -5 on viewA only
		const minusFiveA = viewA.container.querySelectorAll(
			".sinitsa-score-button",
		)[0] as HTMLButtonElement;
		minusFiveA.click();

		await vi.waitFor(() => {
			expect(
				viewA.container.querySelector(".sinitsa-score-value")?.textContent,
			).toBe("5");
		});

		expect(getItems(viewA.view)).toEqual([
			{
				file: fileA,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Static A" } },
				],
				score: 5,
			},
		]);
		expect(getItems(viewB.view)).toEqual([
			{
				file: fileB,
				slides: [
					{ label: "note.title", content: { kind: "text", text: "Static B" } },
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
			configValues: { hint1: "note.title" },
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
				"fresh.md": { score: 88 },
			},
			configValues: { hint1: "note.title" },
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
			.mockImplementationOnce(async () => 88);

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
				score: 88,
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
				score: 88,
			},
		]);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Fresh");
		expect(
			container.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("88");
	});

	it("renders empty state and keeps header hidden when groupedData is empty", async () => {
		const { view, container } = createView({ groups: [] });
		mountedContainers.push(container);
		view.onload();

		await view.onDataUpdated();

		expect(container.querySelector(".sinitsa-header")).toBeNull();
		expect(container.querySelector(".sinitsa-empty-state")?.textContent).toBe(
			"No items match this base's filters.",
		);
	});

	it("renders rich Bases Value slides via value.renderTo(el, app.renderContext)", async () => {
		const file = createMockFile("notes/rich.md");
		const renderTo = vi.fn((el: HTMLElement) => {
			const span = document.createElement("span");
			span.className = "rich-list";
			span.textContent = "tag1, tag2";
			el.appendChild(span);
		});
		const richEntry = {
			file,
			getValue: vi.fn(() => ({
				toString: () => "tag1, tag2",
				renderTo,
			})),
		} as unknown as ReturnType<typeof createMockEntry>;

		const { view, container, appCtx } = createView({
			configValues: { hint1: "note.tags" },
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
			expect(el?.querySelector("span.rich-list")?.textContent).toBe(
				"tag1, tag2",
			);
		});
	});
});
