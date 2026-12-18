import { afterEach, describe, expect, it, vi } from "vitest";
import type { Signal } from "@preact/signals";
import type { BasesEntry, TFile } from "obsidian";
import { RandomPartialView, RandomPartialViewType } from ".";
import { generateIndices } from "../randomIndices";
import type { ObfuscatedItem } from "../store";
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

const mountedViews: RandomPartialView[] = [];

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
	mountedViews.push(view);

	return {
		view,
		parentEl,
		mockApp,
		settingsStore,
	};
}

function getItems(view: RandomPartialView): ObfuscatedItem[] {
	return (
		view as unknown as { itemsSignal: Signal<ObfuscatedItem[]> }
	).itemsSignal.value;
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
		while (mountedViews.length > 0) {
			mountedViews.pop()?.onunload();
		}
		vi.restoreAllMocks();
	});

	it('has type "random-partial-view"', () => {
		const { view } = createView();

		expect(RandomPartialViewType).toBe("random-partial-view");
		expect(view.type).toBe("random-partial-view");
	});

	it("onload() mounts ObfuscatedViewApp inside .sinitsa-view-container with .sinitsa-list and Shuffle button, and onunload() unmounts it", () => {
		const { view, parentEl } = createView();

		view.onload();

		const containerEl = parentEl.querySelector(".sinitsa-view-container");
		expect(containerEl).not.toBeNull();

		const listGroup = containerEl?.querySelector(".sinitsa-list");
		expect(listGroup).not.toBeNull();

		const shuffleButton = getShuffleButton(parentEl);
		expect(shuffleButton.textContent).toContain("Shuffle");

		view.onunload();

		expect(containerEl?.querySelector(".sinitsa-list")).toBeNull();
		expect(containerEl?.innerHTML).toBe("");
	});

	describe("onDataUpdated()", () => {
		it("deterministically samples min(count, entries.length) entries using settings.seed, resolves answer/readings, sets index, loads frontmatter score, and renders DOM", async () => {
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
			const { view, parentEl, settingsStore } = createView({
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

			view.onload();
			await view.onDataUpdated();

			const expectedIndices = generateIndices(seed, count, entries.length);
			const expectedScores: Record<string, number> = {
				"notes/a.md": 10,
				"notes/b.md": 25,
				"notes/c.md": 50,
				"notes/d.md": 75,
				"notes/e.md": 0,
			};

			expect(getItems(view)).toHaveLength(count);
			expect(getItems(view)).toEqual(
				expectedIndices.map((idx) => ({
					answer: `ans-${idx}`,
					readings: `r0-${idx},r1-${idx},r2-${idx},r3-${idx}`,
					index: 2,
					score: expectedScores[files[idx].path],
					file: files[idx],
				})),
			);

			const renderedTexts = Array.from(
				parentEl.querySelectorAll(".sinitsa-reading-chips"),
			).map((el) => el.textContent);
			expect(renderedTexts).toEqual(
				expectedIndices.map((idx) => `r0-${idx}r1-${idx}sr3-${idx}`),
			);

			const renderedScores = Array.from(
				parentEl.querySelectorAll(".sinitsa-score-value"),
			).map((el) => el.textContent);
			expect(renderedScores).toEqual(
				expectedIndices.map((idx) => String(expectedScores[files[idx].path])),
			);

			const firstRun = [...getItems(view)];

			// Re-running with the same seed yields the exact same items and order.
			await view.onDataUpdated();
			expect(getItems(view)).toEqual(firstRun);

			// Changing the seed changes the sampled indices deterministically.
			const nextSeed = 42;
			settingsStore.settings.seed = nextSeed;
			await view.onDataUpdated();

			const nextIndices = generateIndices(nextSeed, count, entries.length);
			expect(nextIndices).not.toEqual(expectedIndices);
			expect(getItems(view).map((item) => item.file)).toEqual(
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

			expect(getItems(view)).toHaveLength(2);
		});

		it("falls back to '-,-,-,-' when readings option is unset or property value is missing, and supports index values 0 through 3", async () => {
			const file = createMockFile("default.md");
			const entry = createMockEntry(file, {
				"file.basename": "default",
			});

			const { view, parentEl } = createView({
				seed: 7,
				config: {},
				groups: [[entry]],
			});

			view.onload();
			await view.onDataUpdated();

			expect(getItems(view)).toEqual([
				{
					answer: "default",
					readings: "-,-,-,-",
					index: 0,
					score: 0,
					file,
				},
			]);
			expect(
				parentEl.querySelector(".sinitsa-reading-chips")?.textContent,
			).toBe("d---");

			// Missing readings property on the entry also falls back to "-,-,-,-".
			view.config = createMockConfig({ readings: "missingProp", index: "1" });
			await view.onDataUpdated();
			expect(getItems(view)[0].readings).toBe("-,-,-,-");
			expect(
				parentEl.querySelector(".sinitsa-reading-chips")?.textContent,
			).toBe("-e--");

			for (const indexStr of ["0", "1", "2", "3"] as const) {
				view.config = createMockConfig({ index: indexStr });
				await view.onDataUpdated();
				expect(getItems(view)[0].index).toBe(Number(indexStr));
			}
		});

		it("resolves vault image paths via resolveHintValue without truncating app:// URLs containing commas", async () => {
			const noteFile = createMockFile("note.md");
			const imgFile = createMockFile("images/kanji.png");
			const commaImgFile = createMockFile("images/a,b,c,d,e.png");
			const entries = [
				createMockEntry(noteFile, {
					answerProp: "kanji",
					readingsProp: "images/kanji.png",
				}),
				createMockEntry(createMockFile("note2.md"), {
					answerProp: "comma-kanji",
					readingsProp: "images/a,b,c,d,e.png",
				}),
			];

			const { view } = createView({
				seed: 1,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "2",
				},
				groups: [entries],
				vaultFiles: {
					"images/kanji.png": imgFile,
					"images/a,b,c,d,e.png": commaImgFile,
				},
			});

			await view.onDataUpdated();

			const items = getItems(view);
			const plainItem = items.find((item) => item.answer === "kanji");
			const commaItem = items.find((item) => item.answer === "comma-kanji");

			expect(plainItem?.readings).toBe("app://local/images/kanji.png");
			expect(commaItem?.readings).toBe("app://local/images/a,b,c,d,e.png");
		});

		it("truncates comma-separated non-app:// readings with > 4 segments to 4 segments while leaving answer unmodified", async () => {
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

			const longItem = getItems(view).find((item) => item.file === file1);
			const exactItem = getItems(view).find((item) => item.file === file2);

			expect(longItem).toMatchObject({
				answer: "1,2,3,4,5,6",
				readings: "a,b,c,d",
			});
			expect(exactItem).toMatchObject({
				answer: "w,x,y,z",
				readings: "p,q,r,s",
			});
		});

		it("flattens multiple groupedData groups into one sample pool", async () => {
			const group1File = createMockFile("group1/a.md");
			const group2File = createMockFile("group2/b.md");
			const group1 = [
				createMockEntry(group1File, {
					answerProp: "first",
					readingsProp: "1,2,3,4",
				}),
			];
			const group2 = [
				createMockEntry(group2File, {
					answerProp: "second",
					readingsProp: "5,6,7,8",
				}),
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

			const expectedIndices = generateIndices(5, 2, 2);
			const expectedFiles = [group1File, group2File];
			const expectedAnswers = ["first", "second"];
			expect(getItems(view)).toHaveLength(2);
			expect(getItems(view).map((item) => item.file)).toEqual(
				expectedIndices.map((idx) => expectedFiles[idx]),
			);
			expect(getItems(view).map((item) => item.answer)).toEqual(
				expectedIndices.map((idx) => expectedAnswers[idx]),
			);
		});

		it("clears itemsSignal and rendered cards when groupedData is empty", async () => {
			const initialFile = createMockFile("initial.md");
			const initialEntry = createMockEntry(initialFile, {
				answerProp: "kept",
				readingsProp: "k,e,p,t",
			});

			const { view, parentEl } = createView({
				seed: 5,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					count: "5",
				},
				groups: [[initialEntry]],
			});

			view.onload();
			await view.onDataUpdated();
			expect(getItems(view)).toHaveLength(1);
			expect(parentEl.querySelectorAll(".sinitsa-card")).toHaveLength(1);

			view.data = createMockQueryResult([]);
			await view.onDataUpdated();

			expect(getItems(view)).toEqual([]);
			expect(parentEl.querySelectorAll(".sinitsa-card")).toHaveLength(0);
		});

		it("ignores stale concurrent onDataUpdated() completions when a newer update has started", async () => {
			const fileSlow = createMockFile("slow.md");
			const fileFast = createMockFile("fast.md");

			const { view, parentEl } = createView({
				seed: 1,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "1",
				},
				groups: [
					[
						createMockEntry(fileSlow, {
							answerProp: "stale-answer",
							readingsProp: "s,t,a,l",
						}),
					],
				],
			});

			let resolveSlowScore!: (score: number) => void;
			const slowScorePromise = new Promise<number>((resolve) => {
				resolveSlowScore = resolve;
			});

			const getScoreSpy = vi
				.spyOn(
					view as unknown as {
						getScore: (file: TFile) => Promise<number>;
					},
					"getScore",
				)
				.mockReturnValueOnce(slowScorePromise)
				.mockResolvedValueOnce(88);

			view.onload();

			const staleUpdatePromise = view.onDataUpdated();

			// Start a newer update before the first one finishes resolving getScore.
			view.data = createMockQueryResult([
				[
					createMockEntry(fileFast, {
						answerProp: "fresh-answer",
						readingsProp: "f,r,e,s",
					}),
				],
			]);
			await view.onDataUpdated();

			expect(getScoreSpy).toHaveBeenCalledTimes(2);
			expect(getItems(view)).toEqual([
				{
					answer: "fresh-answer",
					readings: "f,r,e,s",
					index: 0,
					score: 88,
					file: fileFast,
				},
			]);

			// Now let the older update finish; it must not overwrite the newer state.
			resolveSlowScore(11);
			await staleUpdatePromise;

			expect(getItems(view)).toEqual([
				{
					answer: "fresh-answer",
					readings: "f,r,e,s",
					index: 0,
					score: 88,
					file: fileFast,
				},
			]);
			expect(
				parentEl.querySelector(".sinitsa-reading-chips")?.textContent,
			).toBe("fres");
			expect(
				parentEl.querySelector(".sinitsa-score-value")?.textContent,
			).toBe("88");
		});
	});

	describe("multi-instance isolation", () => {
		it("keeps itemsSignal and DOM isolated across multiple RandomPartialView instances", async () => {
			const fileA = createMockFile("a.md");
			const fileB = createMockFile("b.md");

			const instanceA = createView({
				seed: 1,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "1",
				},
				groups: [
					[
						createMockEntry(fileA, {
							answerProp: "Alpha",
							readingsProp: "a,l,p,h",
						}),
					],
				],
				frontmatter: { "a.md": { score: 15 } },
			});

			const instanceB = createView({
				seed: 2,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					index: "0",
					count: "1",
				},
				groups: [
					[
						createMockEntry(fileB, {
							answerProp: "Beta",
							readingsProp: "b,e,t,a",
						}),
					],
				],
				frontmatter: { "b.md": { score: 40 } },
			});

			instanceA.view.onload();
			instanceB.view.onload();

			await instanceA.view.onDataUpdated();
			await instanceB.view.onDataUpdated();

			expect(getItems(instanceA.view)).toHaveLength(1);
			expect(getItems(instanceA.view)[0].file).toBe(fileA);
			expect(getItems(instanceB.view)).toHaveLength(1);
			expect(getItems(instanceB.view)[0].file).toBe(fileB);

			expect(
				instanceA.parentEl.querySelector(".sinitsa-reading-chips")
					?.textContent,
			).toBe("Alph");
			expect(
				instanceB.parentEl.querySelector(".sinitsa-reading-chips")
					?.textContent,
			).toBe("Beta");

			// Mutating score in instanceA does not affect instanceB.
			const plusFiveA = instanceA.parentEl.querySelectorAll(
				".sinitsa-score-button",
			)[3] as HTMLButtonElement;
			plusFiveA.click();

			await vi.waitFor(() => {
				expect(getItems(instanceA.view)[0].score).toBe(20);
			});

			expect(getItems(instanceB.view)[0].score).toBe(40);
			expect(
				instanceA.parentEl.querySelector(".sinitsa-score-value")?.textContent,
			).toBe("20");
			expect(
				instanceB.parentEl.querySelector(".sinitsa-score-value")?.textContent,
			).toBe("40");
		});
	});

	describe("onShuffle()", () => {
		it('updates config.set("seed", Date.now()) and refreshes items and DOM', async () => {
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

			view.onload();
			await view.onDataUpdated();

			const newSeed = 987654;
			vi.spyOn(Date, "now").mockReturnValue(newSeed);
			const onDataUpdatedSpy = vi.spyOn(view, "onDataUpdated");

			getShuffleButton(parentEl).click();

			expect(settingsStore.settings.seed).toBe(1977);
			expect(view.config.set).toHaveBeenCalledWith("seed", newSeed);

			const expectedIndices = generateIndices(newSeed, 2, entries.length);
			await vi.waitFor(() => {
				expect(onDataUpdatedSpy).toHaveBeenCalledTimes(1);
				expect(getItems(view).map((item) => item.file)).toEqual(
					expectedIndices.map((idx) => files[idx]),
				);
			});

			const renderedTexts = Array.from(
				parentEl.querySelectorAll(".sinitsa-reading-chips"),
			).map((el) => el.textContent);
			expect(renderedTexts).toEqual(
				expectedIndices.map((idx) => `ar2-${idx}r3-${idx}r4-${idx}`),
			);
		});

		it("catches rejected onDataUpdated() errors via console.error", async () => {
			const files = [createMockFile("one.md"), createMockFile("two.md")];
			const entries = files.map((file) =>
				createMockEntry(file, {
					answerProp: "only",
					readingsProp: "o,n,l,y",
				}),
			);
			const updateError = new Error("Failed to refresh");

			const { view, parentEl } = createView({
				seed: 10,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					count: "1",
				},
				groups: [entries],
			});

			view.onload();
			await view.onDataUpdated();

			vi.spyOn(Date, "now").mockReturnValue(555555);
			vi.spyOn(view, "onDataUpdated").mockRejectedValueOnce(updateError);
			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			getShuffleButton(parentEl).click();

			await vi.waitFor(() => {
				expect(consoleErrorSpy).toHaveBeenCalledWith(updateError);
			});
		});

		it("shows sample context, disables Shuffle when shown >= total, and renders empty state when total === 0", async () => {
			const files = [createMockFile("one.md"), createMockFile("two.md")];
			const entries = files.map((file) =>
				createMockEntry(file, {
					answerProp: "only",
					readingsProp: "o,n,l,y",
				}),
			);

			const { view, parentEl } = createView({
				seed: 10,
				config: {
					answer: "answerProp",
					readings: "readingsProp",
					count: "1",
				},
				groups: [entries],
			});

			view.onload();
			expect(
				parentEl.querySelector(".sinitsa-empty-state")?.textContent,
			).toBe("No items match this base's filters.");
			expect(getShuffleButton(parentEl).disabled).toBe(true);

			await view.onDataUpdated();
			expect(
				parentEl.querySelector(".sinitsa-sample-context")?.textContent,
			).toBe("Showing 1 of 2");
			expect(getShuffleButton(parentEl).disabled).toBe(false);

			view.config = createMockConfig({
				answer: "answerProp",
				readings: "readingsProp",
				count: "5",
			});
			await view.onDataUpdated();
			expect(
				parentEl.querySelector(".sinitsa-sample-context")?.textContent,
			).toBe("Showing 2 of 2");
			expect(getShuffleButton(parentEl).disabled).toBe(true);
			expect(getShuffleButton(parentEl).getAttribute("title")).toBe(
				"All items shown",
			);
		});
	});

	describe("onChangeScore()", () => {
		it("calls changeScore and updates only the targeted item's score in itemsSignal and DOM", async () => {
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

			const initialItems = getItems(view).map((item) => ({ ...item }));
			expect(initialItems).toHaveLength(2);

			const cards = parentEl.querySelectorAll(".sinitsa-card");
			expect(cards).toHaveLength(2);

			// ScoreControl buttons in order: -5, -1, +1, +5
			const targetCardButtons = cards[1].querySelectorAll(
				".sinitsa-score-button",
			);
			expect(targetCardButtons).toHaveLength(4);
			const plusFiveButton = targetCardButtons[3] as HTMLButtonElement;

			const expectedUpdatedScore = initialItems[1].score + 5;
			plusFiveButton.click();

			await vi.waitFor(() => {
				expect(getItems(view)[1].score).toBe(expectedUpdatedScore);
			});

			// Untargeted item remains completely unchanged.
			expect(getItems(view)[0]).toEqual(initialItems[0]);

			// Frontmatter was updated only for the targeted file.
			expect(
				mockApp.frontmatterByPath.get(initialItems[1].file.path)?.score,
			).toBe(expectedUpdatedScore);
			expect(
				mockApp.frontmatterByPath.get(initialItems[0].file.path)?.score,
			).toBe(initialItems[0].score);

			// Rendered DOM reflects both scores.
			const renderedScores = Array.from(
				parentEl.querySelectorAll(".sinitsa-score-value"),
			).map((el) => el.textContent);
			expect(renderedScores).toEqual([
				String(initialItems[0].score),
				String(expectedUpdatedScore),
			]);
		});
	});

	it("continues using resolveHintValue (plain strings) for answer and readings even when Value has renderTo", async () => {
		const file = createMockFile("notes/partial.md");
		const answerRenderTo = vi.fn();
		const readingsRenderTo = vi.fn();
		const entry = {
			file,
			getValue: vi.fn((propId: string) =>
				propId === "answerProp"
					? { toString: () => "word", renderTo: answerRenderTo }
					: { toString: () => "w,o,r,d", renderTo: readingsRenderTo },
			),
		} as unknown as BasesEntry;

		const { view } = createView({
			seed: 1,
			config: {
				answer: "answerProp",
				readings: "readingsProp",
				index: "1",
				count: "1",
			},
			groups: [[entry]],
		});

		await view.onDataUpdated();

		expect(getItems(view)).toEqual([
			{
				answer: "word",
				readings: "w,o,r,d",
				index: 1,
				score: 0,
				file,
			},
		]);
		expect(answerRenderTo).not.toHaveBeenCalled();
		expect(readingsRenderTo).not.toHaveBeenCalled();
	});
});
