import { BasesEntry, Keymap, TFile } from "obsidian";
import { BaseSinitsaView } from "./BaseSinitsaView";
import type { SettingsStore } from "./main";
import {
	createMockApp,
	createMockController,
	createMockEntry,
	createMockFile,
	createMockQueryResult,
	createMockSettingsStore,
} from "../test/factories";
import { generateIndices } from "./randomIndices";

class ConcreteSinitsaView extends BaseSinitsaView {
	readonly type = "test-sinitsa-view";

	onDataUpdated(): void {}

	getExposedContainerEl(): HTMLElement {
		return this.containerEl;
	}

	exposeGetScore(file: TFile): Promise<number> {
		return this.getScore(file);
	}

	exposeChangeScore(file: TFile, delta: number): Promise<number> {
		return this.changeScore(file, delta);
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
}

function createView(options?: {
	frontmatter?: Record<string, Record<string, unknown>>;
	seed?: number;
}) {
	const mockApp = createMockApp({ frontmatter: options?.frontmatter });
	const controller = createMockController();
	const parentEl = document.createElement("div");
	const settingsStore: SettingsStore = createMockSettingsStore(options?.seed);
	const view = new ConcreteSinitsaView(controller, parentEl, settingsStore);
	view.app = mockApp.app;

	return {
		view,
		parentEl,
		settingsStore,
		...mockApp,
	};
}

describe("BaseSinitsaView", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("constructor", () => {
		it("creates .bases-example-view-container inside parentEl and binds settingsStore", () => {
			const { view, parentEl, settingsStore } = createView({ seed: 2026 });

			const containerEl = view.getExposedContainerEl();
			expect(containerEl).toBeInstanceOf(HTMLDivElement);
			expect(containerEl.className).toBe("bases-example-view-container");
			expect(parentEl.contains(containerEl)).toBe(true);
			expect(
				parentEl.querySelector(".bases-example-view-container"),
			).toBe(containerEl);
			expect(view.settingsStore).toBe(settingsStore);
		});
	});

	describe("getScore", () => {
		it("returns fm.score when present", async () => {
			const file = createMockFile("notes/alpha.md");
			const { view, processFrontMatter } = createView({
				frontmatter: { "notes/alpha.md": { score: 42 } },
			});

			const score = await view.exposeGetScore(file);

			expect(score).toBe(42);
			expect(processFrontMatter).toHaveBeenCalledTimes(1);
			expect(processFrontMatter).toHaveBeenCalledWith(
				file,
				expect.any(Function),
			);
		});

		it("defaults to 0 when fm.score is missing", async () => {
			const file = createMockFile("notes/missing-score.md");
			const { view } = createView({
				frontmatter: { "notes/missing-score.md": { title: "No score" } },
			});

			const score = await view.exposeGetScore(file);

			expect(score).toBe(0);
		});

		it("logs via console.error and returns 0 when processFrontMatter rejects", async () => {
			const file = createMockFile("notes/error.md");
			const { view, processFrontMatter } = createView();
			const error = new Error("frontmatter read failed");
			processFrontMatter.mockRejectedValueOnce(error);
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

		it("logs via console.error and returns 0 when processFrontMatter rejects", async () => {
			const file = createMockFile("notes/write-error.md");
			const { view, processFrontMatter } = createView();
			const error = new Error("frontmatter write failed");
			processFrontMatter.mockRejectedValueOnce(error);
			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});

			const updated = await view.exposeChangeScore(file, 10);

			expect(updated).toBe(0);
			expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
			expect(consoleErrorSpy).toHaveBeenCalledWith(error);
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

		it("getSampledEntries() samples deterministically across flattened groups and returns [] when empty", () => {
			const { view } = createView({ seed: 1977 });
			const entry1 = createMockEntry(createMockFile("a.md"));
			const entry2 = createMockEntry(createMockFile("b.md"));
			const entry3 = createMockEntry(createMockFile("c.md"));
			const all = [entry1, entry2, entry3];

			view.data = createMockQueryResult([[entry1], [entry2, entry3]]);
			const expected = generateIndices(1977, 2, 3).map((idx) => all[idx]);
			expect(view.exposeGetSampledEntries(2)).toEqual(expected);
			expect(view.exposeGetSampledEntries(10)).toHaveLength(3);

			view.data = createMockQueryResult([]);
			expect(view.exposeGetSampledEntries(5)).toEqual([]);
		});
	});
});
