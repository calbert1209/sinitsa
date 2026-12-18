import { Signal } from "@preact/signals";
import { BasesEntry, Keymap, Notice, TFile } from "obsidian";
import { h, render } from "preact";
import { BaseSinitsaView } from "./BaseSinitsaView";
import { SinitsaEvent } from "./events";
import type { SettingsStore } from "./main";
import { generateIndices, generateWeightedIndices } from "./randomIndices";
import { BaseItem, createItemsSignal } from "./store";
import {
	createMockApp,
	createMockConfig,
	createMockController,
	createMockEntry,
	createMockFile,
	createMockQueryResult,
	createMockSettingsStore,
} from "../test/factories";

class ConcreteSinitsaView extends BaseSinitsaView {
	readonly type = "test-sinitsa-view";

	onDataUpdated = vi.fn(async () => {});

	getExposedContainerEl(): HTMLElement {
		return this.containerEl;
	}

	exposeGetScore(file: TFile): Promise<number> {
		return this.getScore(file);
	}

	exposeChangeScore(file: TFile, delta: number): Promise<number | undefined> {
		return this.changeScore(file, delta);
	}

	exposeNextUpdateToken(): number {
		return this.nextUpdateToken();
	}

	exposeIsCurrentUpdate(token: number): boolean {
		return this.isCurrentUpdate(token);
	}

	exposeGetSeed(): number {
		return this.getSeed();
	}

	exposeRunShuffle(): Promise<void> {
		return this.runShuffle();
	}

	exposeUpdateItemScore<T extends BaseItem>(
		itemsSignal: Signal<T[]>,
		index: number,
		file: TFile,
		delta: number,
	): Promise<void> {
		return this.updateItemScore(itemsSignal, index, file, delta);
	}

	exposeOnClickItem(event: MouseEvent, filePath: string): void {
		this.onClickItem(event, filePath);
	}

	exposeGetAllEntries(): BasesEntry[] {
		return this.getAllEntries();
	}

	exposeGetSampledEntries(count: number): BasesEntry[] {
		return this.getSampledEntries(count);
	}

	exposeGetScoreConfig() {
		return this.getScoreConfig();
	}
}

function createView(options?: {
	frontmatter?: Record<string, Record<string, unknown>>;
	seed?: number;
	config?: Record<string, unknown>;
	settingsStore?: SettingsStore;
}) {
	const mockApp = createMockApp({ frontmatter: options?.frontmatter });
	const controller = createMockController();
	const parentEl = document.createElement("div");
	const settingsStore: SettingsStore =
		options?.settingsStore ?? createMockSettingsStore(options?.seed);
	const config = createMockConfig(options?.config);
	const view = new ConcreteSinitsaView(controller, parentEl, settingsStore);
	view.app = mockApp.app;
	view.config = config;

	return {
		view,
		parentEl,
		settingsStore,
		config,
		...mockApp,
	};
}

const mockNotice = Notice as unknown as {
	messages: string[];
	spy: ReturnType<typeof vi.fn>;
};

describe("BaseSinitsaView", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("constructor", () => {
		it("creates .sinitsa-view-container inside parentEl and binds settingsStore", () => {
			const { view, parentEl, settingsStore } = createView({ seed: 2026 });

			const containerEl = view.getExposedContainerEl();
			expect(containerEl).toBeInstanceOf(HTMLDivElement);
			expect(containerEl.className).toBe("sinitsa-view-container");
			expect(parentEl.contains(containerEl)).toBe(true);
			expect(parentEl.querySelector(".sinitsa-view-container")).toBe(
				containerEl,
			);
			expect(view.settingsStore).toBe(settingsStore);
		});
	});

	describe("onunload", () => {
		it("unmounts Preact tree from containerEl", () => {
			const { view } = createView();
			const containerEl = view.getExposedContainerEl();

			render(h("div", { className: "mounted-node" }, "Content"), containerEl);
			expect(containerEl.querySelector(".mounted-node")).not.toBeNull();

			view.onunload();

			expect(containerEl.querySelector(".mounted-node")).toBeNull();
			expect(containerEl.childNodes).toHaveLength(0);
		});
	});

	describe("getScore", () => {
		it("reads fm.score via metadataCache.getFileCache without calling processFrontMatter", async () => {
			const file = createMockFile("notes/alpha.md");
			const { view, getFileCache, processFrontMatter } = createView({
				frontmatter: { "notes/alpha.md": { score: 42 } },
			});

			const score = await view.exposeGetScore(file);

			expect(score).toBe(42);
			expect(getFileCache).toHaveBeenCalledTimes(1);
			expect(getFileCache).toHaveBeenCalledWith(file);
			expect(processFrontMatter).not.toHaveBeenCalled();
		});

		it("parses trimmed numeric strings via parseScore", async () => {
			const file = createMockFile("notes/string-score.md");
			const { view } = createView({
				frontmatter: { "notes/string-score.md": { score: " 37 " } },
			});

			const score = await view.exposeGetScore(file);

			expect(score).toBe(37);
		});

		it("defaults to 0 when fm.score is missing, file cache is null, or score is non-numeric/NaN", async () => {
			const missingFile = createMockFile("notes/missing-score.md");
			const uncachedFile = createMockFile("notes/uncached.md");
			const nonNumericFile = createMockFile("notes/non-numeric.md");
			const emptyStringFile = createMockFile("notes/empty-string.md");
			const nanFile = createMockFile("notes/nan.md");
			const { view } = createView({
				frontmatter: {
					"notes/missing-score.md": { title: "No score" },
					"notes/non-numeric.md": { score: "not-a-number" },
					"notes/empty-string.md": { score: "   " },
					"notes/nan.md": { score: Number.NaN },
				},
			});

			expect(await view.exposeGetScore(missingFile)).toBe(0);
			expect(await view.exposeGetScore(uncachedFile)).toBe(0);
			expect(await view.exposeGetScore(nonNumericFile)).toBe(0);
			expect(await view.exposeGetScore(emptyStringFile)).toBe(0);
			expect(await view.exposeGetScore(nanFile)).toBe(0);
		});

		it("logs via console.error and returns 0 when getFileCache throws", async () => {
			const file = createMockFile("notes/error.md");
			const { view, getFileCache } = createView();
			const error = new Error("metadata cache read failed");
			getFileCache.mockImplementationOnce(() => {
				throw error;
			});
			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			const score = await view.exposeGetScore(file);

			expect(score).toBe(0);
			expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
			expect(consoleErrorSpy).toHaveBeenCalledWith(error);
		});
	});

	describe("changeScore", () => {
		it("adds delta to existing fm.score and persists fm.score", async () => {
			const file = createMockFile("notes/beta.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: { "notes/beta.md": { score: 50 } },
			});

			const updated = await view.exposeChangeScore(file, 15);

			expect(updated).toBe(65);
			expect(frontmatterByPath.get("notes/beta.md")?.score).toBe(65);

			const decremented = await view.exposeChangeScore(file, -20);
			expect(decremented).toBe(45);
			expect(frontmatterByPath.get("notes/beta.md")?.score).toBe(45);
		});

		it("parses numeric string fm.score numerically instead of concatenating", async () => {
			const file = createMockFile("notes/string.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: { "notes/string.md": { score: "10" } },
			});

			const updated = await view.exposeChangeScore(file, 5);

			expect(updated).toBe(15);
			expect(frontmatterByPath.get("notes/string.md")?.score).toBe(15);
		});

		it("falls back to 0 when fm.score is non-numeric or NaN before applying delta", async () => {
			const badFile = createMockFile("notes/bad.md");
			const nanFile = createMockFile("notes/nan-write.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: {
					"notes/bad.md": { score: "invalid" },
					"notes/nan-write.md": { score: Number.NaN },
				},
			});

			expect(await view.exposeChangeScore(badFile, 12)).toBe(12);
			expect(frontmatterByPath.get("notes/bad.md")?.score).toBe(12);

			expect(await view.exposeChangeScore(nanFile, 8)).toBe(8);
			expect(frontmatterByPath.get("notes/nan-write.md")?.score).toBe(8);
		});

		it("uses 0 when fm.score is missing before applying delta", async () => {
			const file = createMockFile("notes/new.md");
			const { view, frontmatterByPath } = createView();

			const updated = await view.exposeChangeScore(file, 25);

			expect(updated).toBe(25);
			expect(frontmatterByPath.get("notes/new.md")?.score).toBe(25);
		});

		it("clamps score to 100 at the upper bound and persists it", async () => {
			const file = createMockFile("notes/upper.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: { "notes/upper.md": { score: 95 } },
			});

			const updated = await view.exposeChangeScore(file, 20);

			expect(updated).toBe(100);
			expect(frontmatterByPath.get("notes/upper.md")?.score).toBe(100);
		});

		it("clamps score to 0 at the lower bound and persists it", async () => {
			const file = createMockFile("notes/lower.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: { "notes/lower.md": { score: 5 } },
			});

			const updated = await view.exposeChangeScore(file, -20);

			expect(updated).toBe(0);
			expect(frontmatterByPath.get("notes/lower.md")?.score).toBe(0);
		});

		it("logs via console.error, creates a Notice, and returns undefined when processFrontMatter rejects", async () => {
			const file = createMockFile("notes/write-error.md");
			const { view, processFrontMatter } = createView();
			const error = new Error("frontmatter write failed");
			processFrontMatter.mockRejectedValueOnce(error);
			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			const updated = await view.exposeChangeScore(file, 10);

			expect(updated).toBeUndefined();
			expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
			expect(consoleErrorSpy).toHaveBeenCalledWith(error);
			expect(mockNotice.messages).toEqual([
				"Could not update score: frontmatter write failed",
			]);
			expect(mockNotice.spy).toHaveBeenCalledWith(
				"Could not update score: frontmatter write failed",
				undefined,
			);
		});
	});

	describe("async concurrency guard", () => {
		it("tracks latest update token via nextUpdateToken and isCurrentUpdate", () => {
			const { view } = createView();

			const firstToken = view.exposeNextUpdateToken();
			expect(view.exposeIsCurrentUpdate(firstToken)).toBe(true);

			const secondToken = view.exposeNextUpdateToken();
			expect(secondToken).toBeGreaterThan(firstToken);
			expect(view.exposeIsCurrentUpdate(firstToken)).toBe(false);
			expect(view.exposeIsCurrentUpdate(secondToken)).toBe(true);
		});
	});

	describe("getSeed and runShuffle", () => {
		it("falls back to settings.seed when config seed is absent or invalid, and parses finite number or numeric string", () => {
			const { view: defaultView } = createView({ seed: 1977 });
			expect(defaultView.exposeGetSeed()).toBe(1977);

			const { view: emptyStrView } = createView({
				seed: 1977,
				config: { seed: "   " },
			});
			expect(emptyStrView.exposeGetSeed()).toBe(1977);

			const { view: nanView } = createView({
				seed: 1977,
				config: { seed: Number.NaN },
			});
			expect(nanView.exposeGetSeed()).toBe(1977);

			const { view: boolView } = createView({
				seed: 1977,
				config: { seed: true },
			});
			expect(boolView.exposeGetSeed()).toBe(1977);

			const { view: numericStrView } = createView({
				seed: 1977,
				config: { seed: " 4242 " },
			});
			expect(numericStrView.exposeGetSeed()).toBe(4242);

			const { view: numericView } = createView({
				seed: 1977,
				config: { seed: 31415 },
			});
			expect(numericView.exposeGetSeed()).toBe(31415);
		});

		it("two view instances of the same type with separate configs keep independent seeds when one shuffles and saveSettings is not called", async () => {
			vi.spyOn(Date, "now").mockReturnValue(987654321);
			const sharedSettingsStore = createMockSettingsStore(1977);
			const { view: viewA, config: configA } = createView({
				settingsStore: sharedSettingsStore,
				config: { seed: 111 },
			});
			const { view: viewB, config: configB } = createView({
				settingsStore: sharedSettingsStore,
				config: { seed: 222 },
			});

			await viewA.exposeRunShuffle();

			expect(configA.set).toHaveBeenCalledWith("seed", 987654321);
			expect(viewA.exposeGetSeed()).toBe(987654321);
			expect(viewB.exposeGetSeed()).toBe(222);
			expect(configB.set).not.toHaveBeenCalled();
			expect(sharedSettingsStore.saveSettings).not.toHaveBeenCalled();
			expect(viewA.onDataUpdated).toHaveBeenCalledTimes(1);
			expect(viewB.onDataUpdated).not.toHaveBeenCalled();
		});

		it("runShuffle logs error and creates a Notice when onDataUpdated rejects", async () => {
			const { view } = createView();
			const updateErr = new Error("update failed");
			view.onDataUpdated.mockRejectedValueOnce(updateErr);
			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			await view.exposeRunShuffle();

			expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
			expect(consoleErrorSpy).toHaveBeenCalledWith(updateErr);
			expect(mockNotice.messages).toEqual([
				"Could not shuffle view: update failed",
			]);
		});

		it("dispatches runShuffle when SinitsaEvent.shuffle is dispatched on containerEl", async () => {
			const { view, parentEl, config, settingsStore } = createView();
			const containerEl = parentEl.querySelector(
				".sinitsa-view-container",
			) as HTMLElement;
			expect(containerEl).not.toBeNull();

			containerEl.dispatchEvent(new CustomEvent(SinitsaEvent.shuffle));

			await vi.waitFor(() => {
				expect(config.set).toHaveBeenCalledWith("seed", expect.any(Number));
				expect(view.onDataUpdated).toHaveBeenCalledTimes(1);
			});
			expect(settingsStore.saveSettings).not.toHaveBeenCalled();
		});
	});

	describe("updateItemScore", () => {
		it("updates score in frontmatter and updates matching item in itemsSignal", async () => {
			const file1 = createMockFile("notes/one.md");
			const file2 = createMockFile("notes/two.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: {
					"notes/one.md": { score: 20 },
					"notes/two.md": { score: 98 },
				},
			});
			const itemsSignal = createItemsSignal<BaseItem>();
			const initialItems: BaseItem[] = [
				{ file: file1, score: 20 },
				{ file: file2, score: 98 },
			];
			itemsSignal.value = initialItems;

			await view.exposeUpdateItemScore(itemsSignal, 1, file2, 5);

			expect(frontmatterByPath.get("notes/two.md")?.score).toBe(100);
			expect(itemsSignal.value).toEqual([
				{ file: file1, score: 20 },
				{ file: file2, score: 100 },
			]);
			expect(itemsSignal.value).not.toBe(initialItems);
		});

		it("keeps previous score in itemsSignal and creates a Notice when processFrontMatter fails", async () => {
			const file = createMockFile("notes/fail.md");
			const { view, processFrontMatter } = createView({
				frontmatter: { "notes/fail.md": { score: 40 } },
			});
			processFrontMatter.mockRejectedValueOnce(new Error("read-only file"));
			vi.spyOn(console, "error").mockImplementation(() => {});
			const itemsSignal = createItemsSignal<BaseItem>();
			const initialItems: BaseItem[] = [{ file, score: 40 }];
			itemsSignal.value = initialItems;

			await view.exposeUpdateItemScore(itemsSignal, 0, file, 5);

			expect(itemsSignal.value).toBe(initialItems);
			expect(itemsSignal.value[0].score).toBe(40);
			expect(mockNotice.messages).toEqual([
				"Could not update score: read-only file",
			]);
		});

		it("does not update itemsSignal when index is out of bounds", async () => {
			const file = createMockFile("notes/only.md");
			const { view } = createView({
				frontmatter: { "notes/only.md": { score: 10 } },
			});
			const itemsSignal = createItemsSignal<BaseItem>();
			const initialItems: BaseItem[] = [{ file, score: 10 }];
			itemsSignal.value = initialItems;

			await view.exposeUpdateItemScore(itemsSignal, 5, file, 5);

			expect(itemsSignal.value).toBe(initialItems);
		});
	});

	describe("onClickItem", () => {
		it("opens link in same tab for unmodified click", () => {
			const { view, openLinkText } = createView();
			const event = new MouseEvent("click");

			view.exposeOnClickItem(event, "folder/note.md");

			expect(Keymap.isModEvent).toHaveBeenCalledTimes(1);
			expect(Keymap.isModEvent).toHaveBeenCalledWith(event);
			expect(openLinkText).toHaveBeenCalledTimes(1);
			expect(openLinkText).toHaveBeenCalledWith("folder/note.md", "", false);
		});

		it("opens link in new tab for Ctrl-modified click", () => {
			const { view, openLinkText } = createView();
			const event = new MouseEvent("click", { ctrlKey: true });

			view.exposeOnClickItem(event, "folder/note.md");

			expect(Keymap.isModEvent).toHaveBeenCalledTimes(1);
			expect(Keymap.isModEvent).toHaveBeenCalledWith(event);
			expect(openLinkText).toHaveBeenCalledTimes(1);
			expect(openLinkText).toHaveBeenCalledWith("folder/note.md", "", true);
		});

		it("opens link in new tab for Cmd-modified click", () => {
			const { view, openLinkText } = createView();
			const event = new MouseEvent("click", { metaKey: true });

			view.exposeOnClickItem(event, "folder/note.md");

			expect(Keymap.isModEvent).toHaveBeenCalledTimes(1);
			expect(Keymap.isModEvent).toHaveBeenCalledWith(event);
			expect(openLinkText).toHaveBeenCalledTimes(1);
			expect(openLinkText).toHaveBeenCalledWith("folder/note.md", "", true);
		});
	});

	describe("getAllEntries and getSampledEntries", () => {
		it("getAllEntries() flattens multiple groupedData groups in order and returns [] when empty", () => {
			const { view } = createView();
			const entry1 = createMockEntry(createMockFile("a.md"));
			const entry2 = createMockEntry(createMockFile("b.md"));
			const entry3 = createMockEntry(createMockFile("c.md"));

			view.data = createMockQueryResult([[entry1], [entry2, entry3]]);
			expect(view.exposeGetAllEntries()).toEqual([entry1, entry2, entry3]);

			view.data = createMockQueryResult([]);
			expect(view.exposeGetAllEntries()).toEqual([]);
		});

		it("getSampledEntries() samples deterministically using getSeed() across flattened groups and returns [] when empty", () => {
			const { view } = createView({
				seed: 1977,
				config: { seed: 31415 },
			});
			const entry1 = createMockEntry(createMockFile("a.md"));
			const entry2 = createMockEntry(createMockFile("b.md"));
			const entry3 = createMockEntry(createMockFile("c.md"));
			const all = [entry1, entry2, entry3];

			view.data = createMockQueryResult([[entry1], [entry2, entry3]]);
			const expected = generateIndices(31415, 2, 3).map((idx) => all[idx]);
			expect(view.exposeGetSampledEntries(2)).toEqual(expected);
			expect(view.exposeGetSampledEntries(10)).toHaveLength(3);

			view.data = createMockQueryResult([]);
			expect(view.exposeGetSampledEntries(5)).toEqual([]);
		});

		it("getSampledEntries() uses weighted sampling when preferLowScores is true and uniform sampling when false", () => {
			const fileLow = createMockFile("notes/low.md");
			const fileMid = createMockFile("notes/mid.md");
			const fileHigh = createMockFile("notes/high.md");
			const entryLow = createMockEntry(fileLow);
			const entryMid = createMockEntry(fileMid);
			const entryHigh = createMockEntry(fileHigh);
			const all = [entryLow, entryMid, entryHigh];
			const frontmatter = {
				"notes/low.md": { mastery: 0 },
				"notes/mid.md": { mastery: 50 },
				"notes/high.md": { mastery: 100 },
			};

			const { view: weightedView } = createView({
				frontmatter,
				config: {
					seed: 31415,
					scoreProperty: "note.mastery",
					scoreMax: "100",
					preferLowScores: true,
				},
			});
			weightedView.data = createMockQueryResult([[entryLow, entryMid, entryHigh]]);
			// weights: max(1, 100 - 0 + 1) = 101, max(1, 100 - 50 + 1) = 51, max(1, 100 - 100 + 1) = 1
			const expectedWeighted = generateWeightedIndices(31415, 2, [101, 51, 1]).map(
				(idx) => all[idx],
			);
			expect(weightedView.exposeGetSampledEntries(2)).toEqual(expectedWeighted);

			const { view: uniformView } = createView({
				frontmatter,
				config: {
					seed: 31415,
					scoreProperty: "note.mastery",
					scoreMax: "100",
					preferLowScores: false,
				},
			});
			uniformView.data = createMockQueryResult([[entryLow, entryMid, entryHigh]]);
			const expectedUniform = generateIndices(31415, 2, 3).map((idx) => all[idx]);
			expect(uniformView.exposeGetSampledEntries(2)).toEqual(expectedUniform);
		});
	});

	describe("configurable scoreProperty, range, and getScoreConfig", () => {
		it("reads and writes the configured scoreProperty (stripping note. prefix) and clamps to [min, max]", async () => {
			const file = createMockFile("notes/custom-score.md");
			const { view, frontmatterByPath } = createView({
				frontmatter: { "notes/custom-score.md": { mastery: 15 } },
				config: {
					scoreProperty: "note.mastery",
					scoreMin: "-5",
					scoreMax: "10",
					smallStep: "2",
					largeStep: "4",
					cardSize: "large",
				},
			});

			expect(await view.exposeGetScore(file)).toBe(10);
			expect(await view.exposeChangeScore(file, -20)).toBe(-5);
			expect(frontmatterByPath.get("notes/custom-score.md")?.mastery).toBe(-5);
			expect(await view.exposeChangeScore(file, 8)).toBe(3);
			expect(frontmatterByPath.get("notes/custom-score.md")?.mastery).toBe(3);

			expect(view.exposeGetScoreConfig()).toEqual({
				min: -5,
				max: 10,
				smallStep: 2,
				largeStep: 4,
				cardSize: "large",
			});
		});
	});
});
