import {
	BasesEntry,
	TFile,
} from "obsidian";
import { getObfuscatedViewOptionValue } from "../ViewOption";
import { createElement, render } from "preact";
import { ObfuscatedViewApp } from "../App";
import {
	ObfuscatedItem,
	obfuscatedItemsSignal,
} from "../store";
import { generateIndices } from "../randomIndices";
import { BaseSinitsaView } from "../BaseSinitsaView";

export const RandomPartialViewType = "random-partial-view";

export class RandomPartialView extends BaseSinitsaView {
	readonly type = RandomPartialViewType;

	private onChangeScore = async (index: number, file: TFile, d: number) => {
		const score = await this.changeScore(file, d);

		obfuscatedItemsSignal.value = obfuscatedItemsSignal.value.map(
			(item: ObfuscatedItem, i: number) => {
				if (i === index) {
					return {
						...item,
						score,
					};
				}

				return item;
			},
		);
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
			createElement(ObfuscatedViewApp, {
				onChangeScore,
				onClickItem,
				onShuffle,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const { answer, readings, index: charIndex, count } = getObfuscatedViewOptionValue(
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

			const obfuscatedItems: ObfuscatedItem[] = [];

			for (let i = 0; i < pickedEntries.length; i++) {
				const entry = pickedEntries[i];
				const [safeAnswer, safeReadings] = [answer, readings].map(
					(hint) => {
						const hintValue = hint
							? entry.getValue(hint)?.toString()
							: undefined;
						if (hintValue?.startsWith("images/")) {
							const image =
								this.app.vault.getFileByPath(hintValue);
							return image
								? this.app.vault.getResourcePath(image)
								: hintValue;
						}
						if (hintValue && hintValue.split(",").length > 4) {
							return hintValue.split(",").slice(0, 4).join(",");
						}

						return hintValue && hintValue !== "null"
							? hintValue
							: undefined;
					},
				);

				const score = await this.getScore(entry.file);

				obfuscatedItems.push({
					answer: safeAnswer,
					readings: safeReadings,
					index: charIndex,
					score,
					file: entry.file,
				});
			}

			obfuscatedItemsSignal.value = obfuscatedItems;
		}
	}
}
