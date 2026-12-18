import { Signal } from "@preact/signals";
import {
	BasesEntry,
	BasesView,
	Keymap,
	Notice,
	QueryController,
	TFile,
} from "obsidian";
import { render } from "preact";
import { SinitsaEvent } from "./events";
import { SettingsStore } from "./main";
import { generateIndices, generateWeightedIndices } from "./randomIndices";
import { BaseItem } from "./store";
import {
	getScoreViewOptions,
	isPreferLowScores,
	ScoreViewOptions,
} from "./ViewOption";

export abstract class BaseSinitsaView extends BasesView {
	readonly settingsStore: SettingsStore;
	protected containerEl: HTMLElement;
	private updateSeq = 0;

	constructor(
		controller: QueryController,
		parentEl: HTMLElement,
		settingsStore: SettingsStore,
	) {
		super(controller);
		this.containerEl = parentEl.createDiv("sinitsa-view-container");
		this.containerEl.addEventListener(SinitsaEvent.shuffle, () => {
			void this.runShuffle();
		});
		this.settingsStore = settingsStore;
	}

	public onunload(): void {
		render(null, this.containerEl);
	}

	protected parseScore = (raw: unknown): number => {
		if (typeof raw === "number") {
			return Number.isFinite(raw) ? raw : 0;
		}
		if (typeof raw === "string") {
			const trimmed = raw.trim();
			if (trimmed === "") {
				return 0;
			}
			const parsed = Number(trimmed);
			return Number.isFinite(parsed) ? parsed : 0;
		}
		return 0;
	};

	protected getScore = async (file: TFile): Promise<number> => {
		const { scoreProperty, min, max } = getScoreViewOptions(this.config);
		try {
			const raw =
				this.app.metadataCache.getFileCache(file)?.frontmatter?.[
					scoreProperty
				];
			return Math.min(max, Math.max(min, this.parseScore(raw)));
		} catch (error: unknown) {
			console.error(error);
			return min;
		}
	};

	protected changeScore = async (
		file: TFile,
		delta: number,
	): Promise<number | undefined> => {
		const { scoreProperty, min, max } = getScoreViewOptions(this.config);
		let score = min;
		try {
			await this.app.fileManager.processFrontMatter(file, (fm) => {
				const nextScore = this.parseScore(fm[scoreProperty]) + delta;
				score = Math.min(Math.max(min, nextScore), max);
				fm[scoreProperty] = score;
			});
			return score;
		} catch (error: unknown) {
			console.error(error);
			const message =
				error instanceof Error ? error.message : String(error);
			new Notice(`Could not update score: ${message}`);
			return undefined;
		}
	};

	protected getScoreConfig = (): Omit<ScoreViewOptions, "scoreProperty"> => {
		const { min, max, smallStep, largeStep, cardSize } = getScoreViewOptions(
			this.config,
		);
		return { min, max, smallStep, largeStep, cardSize };
	};

	protected nextUpdateToken = (): number => ++this.updateSeq;

	protected isCurrentUpdate = (token: number): boolean =>
		token === this.updateSeq;

	protected getSeed = (): number => {
		const raw = this.config?.get("seed");
		if (typeof raw === "number") {
			return Number.isFinite(raw) ? raw : this.settingsStore.settings.seed;
		}
		if (typeof raw === "string") {
			const trimmed = raw.trim();
			if (trimmed !== "") {
				const parsed = Number(trimmed);
				if (Number.isFinite(parsed)) {
					return parsed;
				}
			}
		}
		return this.settingsStore.settings.seed;
	};

	protected runShuffle = async (): Promise<void> => {
		try {
			this.config.set("seed", Date.now());
			await this.onDataUpdated();
		} catch (error: unknown) {
			console.error(error);
			const message =
				error instanceof Error ? error.message : String(error);
			new Notice(`Could not shuffle view: ${message}`);
		}
	};

	protected updateItemScore = async <T extends BaseItem>(
		itemsSignal: Signal<T[]>,
		index: number,
		file: TFile,
		delta: number,
	): Promise<void> => {
		const score = await this.changeScore(file, delta);
		if (
			score === undefined ||
			index < 0 ||
			index >= itemsSignal.value.length
		) {
			return;
		}
		itemsSignal.value = itemsSignal.value.map((item, i) =>
			i === index ? { ...item, score } : item,
		);
	};

	protected getAllEntries = (): BasesEntry[] =>
		this.data.groupedData.flatMap((group) => group.entries);

	protected getSampledEntries = (count: number): BasesEntry[] => {
		const entries = this.getAllEntries();
		const targetCount = Math.min(count, entries.length);
		if (targetCount <= 0) {
			return [];
		}

		if (isPreferLowScores(this.config)) {
			const { scoreProperty, max } = getScoreViewOptions(this.config);
			const weights = entries.map((entry) => {
				const raw =
					this.app.metadataCache.getFileCache(entry.file)?.frontmatter?.[
						scoreProperty
					];
				const score = this.parseScore(raw);
				return Math.max(1, max - score + 1);
			});
			const indices = generateWeightedIndices(
				this.getSeed(),
				targetCount,
				weights,
			);
			return indices.map((index) => entries[index]);
		}

		const indices = generateIndices(
			this.getSeed(),
			targetCount,
			entries.length,
		);
		return indices.map((index) => entries[index]);
	};

	protected onClickItem = (event: MouseEvent, filePath: string) => {
		const modEvent = Keymap.isModEvent(event);
		this.app.workspace.openLinkText(filePath, "", modEvent);
	};
}
