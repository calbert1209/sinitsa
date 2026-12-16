import { TFile } from "obsidian";
import { getObfuscatedViewOptionValue } from "../ViewOption";
import { createElement, render } from "preact";
import { ObfuscatedViewApp } from "../App";
import {
	ObfuscatedItem,
	obfuscatedItemsSignal,
} from "../store";
import { BaseSinitsaView } from "../BaseSinitsaView";
import { resolveHintValue } from "../utils";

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
		render(
			createElement(ObfuscatedViewApp, {
				onChangeScore: this.onChangeScore,
				onClickItem: this.onClickItem,
				onShuffle: this.onShuffle,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const { answer, readings, index: charIndex, count } = getObfuscatedViewOptionValue(
			this.config,
		);
		const pickedEntries = this.getSampledEntries(count);
		const obfuscatedItems: ObfuscatedItem[] = [];

		for (let i = 0; i < pickedEntries.length; i++) {
			const entry = pickedEntries[i];
			const safeAnswer = resolveHintValue(this.app, entry, answer);
			const rawReadings = resolveHintValue(this.app, entry, readings);
			const safeReadings =
				rawReadings && rawReadings.split(",").length > 4
					? rawReadings.split(",").slice(0, 4).join(",")
					: rawReadings;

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
