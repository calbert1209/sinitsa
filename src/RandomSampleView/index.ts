import {
	BasesEntry,
	QueryController,
	TFile,
} from "obsidian";
import { SettingsStore } from "../main";
import { getRandomViewOptionValue } from "../ViewOption";
import { createElement, render } from "preact";
import { RandomViewApp } from "../App";
import { Item, randomItemsSignal } from "../store";
import { generateIndices } from "../randomIndices";
import { BaseSinitsaView } from "../BaseSinitsaView";

export const RandomSampleViewType = "random-sample-view";

export class RandomSampleView extends BaseSinitsaView {
	readonly type = RandomSampleViewType;

	private onChangeScore = async (index: number, file: TFile, d: number) => {
		const score = await this.changeScore(file, d);

		randomItemsSignal.value = randomItemsSignal.value.map((item: Item, i: number) => {
			if (i === index) {
				return {
					...item,
					score,
				};
			}

			return item;
		});
	};

	private onShuffle = () => {
		this.settingsStore.settings.seed = Date.now();
		// Intentionally firing and forgetting.
		this.settingsStore.saveSettings().catch(console.error);
		void this.onDataUpdated();
	};

	public onload(): void {
		const onChangeScore: typeof this.onChangeScore = (...args) =>
			this.onChangeScore(...args);

		const onClickItem: typeof this.onClickItem = (...args) =>
			this.onClickItem(...args);

		const onShuffle = () => this.onShuffle();
		render(
			createElement(RandomViewApp, {
				onChangeScore,
				onClickItem,
				onShuffle,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const { hint1, hint2, hint3, count } = getRandomViewOptionValue(
			this.config,
		);
		for (const group of this.data.groupedData) {
			const pickedEntries: BasesEntry[] = [];
			const indices = generateIndices(
				this.settingsStore.settings.seed,
				Math.min(count, group.entries.length),
				group.entries.length,
			);
			for (const index of indices) {
				pickedEntries.push(group.entries[index]);
			}

			const items: Item[] = [];

			for (let i = 0; i < pickedEntries.length; i++) {
				const entry = pickedEntries[i];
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

			randomItemsSignal.value = items;
		}
	}
}
