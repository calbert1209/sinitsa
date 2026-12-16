import { afterEach, describe, expect, it, vi } from "vitest";
import type { BasesEntry, TFile } from "obsidian";
import { RandomPartialView, RandomPartialViewType } from ".";
import { generateIndices } from "../randomIndices";
import { obfuscatedItemsSignal } from "../store";
import {
	createMockApp,
	createMockConfig,
	createMockController,
	createMockEntry,
	createMockFile,
	createMockQueryResult,
	createMockSettingsStore,
} from "../../test/factories";

type CreateViewOptions = {
	seed?: number;
	config?: Record<string, unknown>;
	groups?: BasesEntry[][];
	frontmatter?: Record<string, Record<string, unknown>>;
	vaultFiles?: Record<string, TFile>;
	saveSettingsImpl?: () => Promise<void>;
};

function createView(options: CreateViewOptions = {}) {
	const parentEl = document.createElement("div");
	const mockApp = createMockApp({
		frontmatter: options.frontmatter,
		vaultFiles: options.vaultFiles,
	});
	const controller = createMockController();
	const settingsStore = createMockSettingsStore(options.seed);
	if (options.saveSettingsImpl) {
		settingsStore.saveSettings = vi.fn(options.saveSettingsImpl);
	}

	const view = new RandomPartialView(controller, parentEl, settingsStore);
	view.app = mockApp.app;
	view.config = createMockConfig(options.config);
	view.data = createMockQueryResult(options.groups ?? []);

	return {
		view,
		parentEl,
		mockApp,
		settingsStore,
	};
}

function getShuffleButton(parentEl: HTMLElement): HTMLButtonElement {
	const buttons = Array.from(parentEl.querySelectorAll("button"));
	const shuffleButton = buttons.find((btn) =>
		btn.textContent?.includes("Shuffle"),
	);
	if (!shuffleButton) {
		throw new Error("Shuffle button not found");
	}
	return shuffleButton;
}

describe("RandomPartialView", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('has type "random-partial-view"', () => {
		const { view } = createView();

		expect(RandomPartialViewType).toBe("random-partial-view");
		expect(view.type).toBe("random-partial-view");
	});

	it("onload() mounts ObfuscatedViewApp inside containerEl with .bases-list-group and Shuffle button", () => {
		const { view, parentEl } = createView();

		view.onload();

		const containerEl = parentEl.querySelector(".bases-example-view-container");
		expect(containerEl).not.toBeNull();

		const listGroup = containerEl?.querySelector(".bases-list-group");
		expect(listGroup).not.toBeNull();

		const shuffleButton = getShuffleButton(parentEl);
		expect(shuffleButton.textContent).toContain("Shuffle");
	});

	describe("onDataUpdated()", () => {
		it("deterministically samples min(count, entries.length) entries using settings.seed, resolves answer/readings, sets index, and loads frontmatter score", async () => {
			const files = [
				createMockFile("notes/a.md"),
				createMockFile("notes/b.md"),
				createMockFile("notes/c.md"),
				createMockFile("notes/d.md"),
				createMockFile("notes/e.md"),
			];
			const entries = files.map((file, i) =>
				createMockEntry(file, {
					answerProp: `ans-${i}`,
					readingsProp: `r0-${i},r1-${i},r2-${i},r3-${i}`,
				}),
			);
			const seed = 1977;
			const count = 3;
			const { view, settingsStore } = createView({
				seed,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "2",
					count: String(count),
				},
				groups: [entries],
				frontmatter: {
					"notes/a.md": { score: 10 },
					"notes/b.md": { score: 25 },
					"notes/c.md": { score: 50 },
					"notes/d.md": { score: 75 },
					// notes/e.md intentionally omitted to verify default score of 0
				},
			});

			await view.onDataUpdated();

			const expectedIndices = generateIndices(seed, count, entries.length);
			const expectedScores: Record<string, number> = {
				"notes/a.md": 10,
				"notes/b.md": 25,
				"notes/c.md": 50,
				"notes/d.md": 75,
				"notes/e.md": 0,
			};

			expect(obfuscatedItemsSignal.value).toHaveLength(count);
			expect(obfuscatedItemsSignal.value).toEqual(
				expectedIndices.map((idx) => ({
					answer: `ans-${idx}`,
					readings: `r0-${idx},r1-${idx},r2-${idx},r3-${idx}`,
					index: 2,
					score: expectedScores[files[idx].path],
					file: files[idx],
				})),
			);

			const firstRun = [...obfuscatedItemsSignal.value];

			// Re-running with the same seed yields the exact same items and order.
			await view.onDataUpdated();
			expect(obfuscatedItemsSignal.value).toEqual(firstRun);

			// Changing the seed changes the sampled indices deterministically.
			const nextSeed = 42;
			settingsStore.settings.seed = nextSeed;
			await view.onDataUpdated();

			const nextIndices = generateIndices(nextSeed, count, entries.length);
			expect(nextIndices).not.toEqual(expectedIndices);
			expect(obfuscatedItemsSignal.value.map((item) => item.file)).toEqual(
				nextIndices.map((idx) => files[idx]),
			);
		});

		it("caps sampled entries at entries.length when count exceeds entries.length", async () => {
			const file1 = createMockFile("one.md");
			const file2 = createMockFile("two.md");
			const entries = [
				createMockEntry(file1, { answer: "one", readings: "a,b,c,d" }),
				createMockEntry(file2, { answer: "two", readings: "e,f,g,h" }),
			];
			const { view } = createView({
				seed: 123,
				config: {
					answer: "answer",
					readings: "readings",
					index: "0",
					count: "10",
				},
				groups: [entries],
			});

			await view.onDataUpdated();

			expect(obfuscatedItemsSignal.value).toHaveLength(2);
		});

		it("applies default option values and supports index values 0 through 3", async () => {
			const file = createMockFile("default.md");
			const entry = createMockEntry(file, {
				"file.basename": "default",
				"-,-,-,-": "x,y,z,w",
			});

			const { view } = createView({
				seed: 7,
				config: {},
				groups: [[entry]],
			});

			await view.onDataUpdated();
			expect(obfuscatedItemsSignal.value).toEqual([
				{
					answer: "default",
					readings: "x,y,z,w",
					index: 0,
					score: 0,
					file,
				},
			]);

			for (const indexStr of ["0", "1", "2", "3"] as const) {
				view.config = createMockConfig({ index: indexStr });
				await view.onDataUpdated();
				expect(obfuscatedItemsSignal.value[0].index).toBe(Number(indexStr));
			}
		});

		it("resolves vault image paths via resolveHintValue", async () => {
			const noteFile = createMockFile("note.md");
			const imgFile = createMockFile("images/kanji.png");
			const entry = createMockEntry(noteFile, {
				answerProp: "kanji",
				readingsProp: "images/kanji.png",
			});

			const { view } = createView({
				seed: 1,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "1",
				},
				groups: [[entry]],
				vaultFiles: { "images/kanji.png": imgFile },
			});

			await view.onDataUpdated();

			expect(obfuscatedItemsSignal.value[0].readings).toBe(
				"app://local/images/kanji.png",
			);
		});

		// Current-behavior quirk: onDataUpdated() maps [answer, readings] through the
		// same comma-truncation helper, so values with > 4 comma-separated segments
		// are truncated to the first 4 segments for BOTH readings and answer.
		it("truncates comma-separated values with > 4 segments to 4 segments for both readings and answer (current behavior)", async () => {
			const file1 = createMockFile("long.md");
			const file2 = createMockFile("exact.md");
			const entries = [
				createMockEntry(file1, {
					answerProp: "1,2,3,4,5,6",
					readingsProp: "a,b,c,d,e",
				}),
				createMockEntry(file2, {
					answerProp: "w,x,y,z",
					readingsProp: "p,q,r,s",
				}),
			];

			const { view } = createView({
				seed: 100,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "1",
					count: "2",
				},
				groups: [entries],
			});

			await view.onDataUpdated();

			const longItem = obfuscatedItemsSignal.value.find(
				(item) => item.file === file1,
			);
			const exactItem = obfuscatedItemsSignal.value.find(
				(item) => item.file === file2,
			);

			expect(longItem).toMatchObject({
				answer: "1,2,3,4",
				readings: "a,b,c,d",
			});
			expect(exactItem).toMatchObject({
				answer: "w,x,y,z",
				readings: "p,q,r,s",
			});
		});

		// Current-behavior quirk: iterating groupedData assigns obfuscatedItemsSignal.value
		// at the end of each group iteration, so later groups overwrite earlier ones.
		it("overwrites obfuscatedItemsSignal.value across multiple groupedData groups so the last group wins (current behavior)", async () => {
			const group1File = createMockFile("group1/a.md");
			const group2File = createMockFile("group2/b.md");
			const group1 = [
				createMockEntry(group1File, { answerProp: "first", readingsProp: "1,2,3,4" }),
			];
			const group2 = [
				createMockEntry(group2File, { answerProp: "second", readingsProp: "5,6,7,8" }),
			];

			const { view } = createView({
				seed: 5,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					count: "5",
				},
				groups: [group1, group2],
			});

			await view.onDataUpdated();

			expect(obfuscatedItemsSignal.value).toHaveLength(1);
			expect(obfuscatedItemsSignal.value[0].file).toBe(group2File);
			expect(obfuscatedItemsSignal.value[0].answer).toBe("second");
		});

		// Current-behavior quirk: when groupedData is empty, the loop body never executes,
		// leaving any prior obfuscatedItemsSignal.value items intact.
		it("leaves prior obfuscatedItemsSignal.value items intact when groupedData is empty (current behavior)", async () => {
			const initialFile = createMockFile("initial.md");
			const initialEntry = createMockEntry(initialFile, {
				answerProp: "kept",
				readingsProp: "k,e,p,t",
			});

			const { view } = createView({
				seed: 5,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					count: "5",
				},
				groups: [[initialEntry]],
			});

			await view.onDataUpdated();
			const priorItems = [...obfuscatedItemsSignal.value];
			expect(priorItems).toHaveLength(1);

			view.data = createMockQueryResult([]);
			await view.onDataUpdated();

			expect(obfuscatedItemsSignal.value).toEqual(priorItems);
		});
	});

	describe("onShuffle()", () => {
		it("updates settings.seed with Date.now(), calls saveSettings(), and triggers onDataUpdated()", async () => {
			const files = [
				createMockFile("a.md"),
				createMockFile("b.md"),
				createMockFile("c.md"),
				createMockFile("d.md"),
			];
			const entries = files.map((file, i) =>
				createMockEntry(file, {
					answerProp: `ans-${i}`,
					readingsProp: `r1-${i},r2-${i},r3-${i},r4-${i}`,
				}),
			);

			const { view, parentEl, settingsStore } = createView({
				seed: 1977,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "2",
				},
				groups: [entries],
			});

			const newSeed = 987654;
			vi.spyOn(Date, "now").mockReturnValue(newSeed);
			const onDataUpdatedSpy = vi.spyOn(view, "onDataUpdated");

			view.onload();
			getShuffleButton(parentEl).click();

			expect(settingsStore.settings.seed).toBe(newSeed);
			expect(settingsStore.saveSettings).toHaveBeenCalledTimes(1);
			expect(onDataUpdatedSpy).toHaveBeenCalledTimes(1);

			const expectedIndices = generateIndices(newSeed, 2, entries.length);
			await vi.waitFor(() => {
				expect(obfuscatedItemsSignal.value.map((item) => item.file)).toEqual(
					expectedIndices.map((idx) => files[idx]),
				);
			});
		});

		it("catches rejected saveSettings() errors via console.error while still updating data", async () => {
			const file = createMockFile("only.md");
			const entry = createMockEntry(file, {
				answerProp: "only",
				readingsProp: "o,n,l,y",
			});
			const saveError = new Error("Failed to persist settings");

			const { view, parentEl } = createView({
				seed: 10,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					count: "1",
				},
				groups: [[entry]],
				saveSettingsImpl: () => Promise.reject(saveError),
			});

			vi.spyOn(Date, "now").mockReturnValue(555555);
			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			view.onload();
			getShuffleButton(parentEl).click();

			await vi.waitFor(() => {
				expect(consoleErrorSpy).toHaveBeenCalledWith(saveError);
				expect(obfuscatedItemsSignal.value).toHaveLength(1);
			});
		});
	});

	describe("onChangeScore()", () => {
		it("calls changeScore and updates only the targeted item's score in obfuscatedItemsSignal.value", async () => {
			const fileA = createMockFile("a.md");
			const fileB = createMockFile("b.md");
			const entries = [
				createMockEntry(fileA, {
					answerProp: "alpha",
					readingsProp: "a,l,p,h",
				}),
				createMockEntry(fileB, {
					answerProp: "beta",
					readingsProp: "b,e,t,a",
				}),
			];

			const { view, parentEl, mockApp } = createView({
				seed: 1977,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "2",
				},
				groups: [entries],
				frontmatter: {
					"a.md": { score: 10 },
					"b.md": { score: 20 },
				},
			});

			view.onload();
			await view.onDataUpdated();

			const initialItems = obfuscatedItemsSignal.value.map((item) => ({
				...item,
			}));
			expect(initialItems).toHaveLength(2);

			const cards = parentEl.querySelectorAll(".custom_view_card");
			expect(cards).toHaveLength(2);

			// ScoreControl buttons in order: -5, -1, +1, +5
			const targetCardButtons = cards[1].querySelectorAll(
				".base-list-score-adjust-button",
			);
			expect(targetCardButtons).toHaveLength(4);
			const plusFiveButton = targetCardButtons[3] as HTMLButtonElement;

			const expectedUpdatedScore = initialItems[1].score + 5;
			plusFiveButton.click();

			await vi.waitFor(() => {
				expect(obfuscatedItemsSignal.value[1].score).toBe(expectedUpdatedScore);
			});

			// Untargeted item remains completely unchanged.
			expect(obfuscatedItemsSignal.value[0]).toEqual(initialItems[0]);

			// Frontmatter was updated only for the targeted file.
			expect(
				mockApp.frontmatterByPath.get(initialItems[1].file.path)?.score,
			).toBe(expectedUpdatedScore);
			expect(
				mockApp.frontmatterByPath.get(initialItems[0].file.path)?.score,
			).toBe(initialItems[0].score);

			// Rendered DOM reflects both scores.
			const renderedScores = Array.from(
				parentEl.querySelectorAll(".base-list-entry-score"),
			).map((el) => el.textContent);
			expect(renderedScores).toEqual([
				String(initialItems[0].score),
				String(expectedUpdatedScore),
			]);
		});
	});
});
