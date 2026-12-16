import {
	BasesEntry,
	BasesView,
	HoverParent,
	HoverPopover,
	Keymap,
	QueryController,
	TFile,
} from "obsidian";
import { SettingsStore } from "./main";
import { generateIndices } from "./randomIndices";

export abstract class BaseSinitsaView extends BasesView implements HoverParent {
	hoverPopover!: HoverPopover | null;
	readonly settingsStore: SettingsStore;
	protected containerEl: HTMLElement;

	constructor(
		controller: QueryController,
		parentEl: HTMLElement,
		settingsStore: SettingsStore,
	) {
		super(controller);
		this.containerEl = parentEl.createDiv("bases-example-view-container");
		this.settingsStore = settingsStore;
	}

	protected getScore = async (file: TFile): Promise<number> => {
		let score = 0;
		try {
			await this.app.fileManager.processFrontMatter(file, (fm) => {
				score = fm.score ?? 0;
			});
		} catch (error: unknown) {
			console.error(error);
		}
		return score;
	};

	protected changeScore = async (
		file: TFile,
		delta: number,
	): Promise<number> => {
		let score = 0;
		try {
			await this.app.fileManager.processFrontMatter(file, (fm) => {
				const nextScore = (fm.score ?? 0) + delta;
				score = Math.min(Math.max(0, nextScore), 100);
				fm.score = score;
			});
		} catch (error: unknown) {
			console.error(error);
		}
		return score;
	};

	protected getAllEntries = (): BasesEntry[] =>
		this.data.groupedData.flatMap((group) => group.entries);

	protected getSampledEntries = (count: number): BasesEntry[] => {
		const entries = this.getAllEntries();
		const indices = generateIndices(
			this.settingsStore.settings.seed,
			Math.min(count, entries.length),
			entries.length,
		);
		return indices.map((index) => entries[index]);
	};

	protected onClickItem = (event: MouseEvent, filePath: string) => {
		const modEvent = Keymap.isModEvent(event);
		this.app.workspace.openLinkText(filePath, "", modEvent);
	};
}
