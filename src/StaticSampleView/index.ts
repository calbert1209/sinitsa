import {
	BasesView,
	HoverParent,
	HoverPopover,
	Keymap,
	QueryController,
	TFile,
} from "obsidian";
import { SettingsStore } from "../main";
import { getStaticViewOptionValue } from "../ViewOption";
import { createElement, render } from "preact";
import { StaticViewApp } from "../App";
import { Item, staticItemsSignal } from "../store";

export const StaticSampleViewType = "static-sample-view";

export class StaticSampleView extends BasesView implements HoverParent {
	readonly type = StaticSampleViewType;
	private containerEl: HTMLElement;
	hoverPopover!: HoverPopover | null;
	readonly settingsStore: SettingsStore;

	constructor(
		controller: QueryController,
		parentEl: HTMLElement,
		settingsStore: SettingsStore,
	) {
		super(controller);
		this.containerEl = parentEl.createDiv("bases-example-view-container");
		this.settingsStore = settingsStore;
	}

	private getScore = async (file: TFile): Promise<number> => {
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

	private changeScore = async (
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

	private onChangeScore = async (index: number, file: TFile, d: number) => {
		const score = await this.changeScore(file, d);

		staticItemsSignal.value = staticItemsSignal.value.map((item: Item, i: number) => {
			if (i === index) {
				return {
					...item,
					score,
				};
			}

			return item;
		});
	};

	private onClickItem = (event: MouseEvent, filePath: string) => {
		const modEvent = Keymap.isModEvent(event);
		this.app.workspace.openLinkText(filePath, "", modEvent);
	};

	public onload(): void {
		const onChangeScore: typeof this.onChangeScore = (...args) =>
			this.onChangeScore(...args);

		const onClickItem: typeof this.onClickItem = (...args) =>
			this.onClickItem(...args);

		render(
			createElement(StaticViewApp, { onChangeScore, onClickItem }),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const { hint1, hint2, hint3 } = getStaticViewOptionValue(this.config);
		for (const group of this.data.groupedData) {
			const items: Item[] = [];

			for (let i = 0; i < group.entries.length; i++) {
				const entry = group.entries[i];
				const [safeHint1, safeHint2, safeHint3] = [
					hint1,
					hint2,
					hint3,
				].map((hint) => {
					const hintValue = hint
						? entry.getValue(hint)?.toString()
						: undefined;
					if (hintValue?.startsWith("images/")) {
						const image = this.app.vault.getFileByPath(hintValue);
						return image
							? this.app.vault.getResourcePath(image)
							: hintValue;
					}
					return hintValue && hintValue !== "null"
						? hintValue
						: undefined;
				});

				const score = await this.getScore(entry.file);

				items.push({
					hint1: safeHint1,
					hint2: safeHint2,
					hint3: safeHint3,
					score,
					file: entry.file,
				});
			}

			staticItemsSignal.value = items;
		}
	}
}
