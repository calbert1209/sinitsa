import { batch } from "@preact/signals";
import { TFile } from "obsidian";
import { createElement, render } from "preact";
import { ObfuscatedViewApp } from "../App";
import { BaseSinitsaView } from "../BaseSinitsaView";
import {
	createItemsSignal,
	createViewMetaSignal,
	ObfuscatedItem,
} from "../store";
import { resolveHintValue } from "../utils";
import { getObfuscatedViewOptionValue } from "../ViewOption";

export const RandomPartialViewType = "random-partial-view";

export class RandomPartialView extends BaseSinitsaView {
	readonly type = RandomPartialViewType;
	private readonly itemsSignal = createItemsSignal<ObfuscatedItem>();
	private readonly metaSignal = createViewMetaSignal();

	private onChangeScore = (
		index: number,
		file: TFile,
		d: number,
	): Promise<void> => this.updateItemScore(this.itemsSignal, index, file, d);

	private onShuffle = (): void => {
		void this.runShuffle();
	};

	public onload(): void {
		render(
			createElement(ObfuscatedViewApp, {
				itemsSignal: this.itemsSignal,
				metaSignal: this.metaSignal,
				onChangeScore: this.onChangeScore,
				onClickItem: this.onClickItem,
				onShuffle: this.onShuffle,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const token = this.nextUpdateToken();
		const {
			answer,
			readings,
			index: charIndex,
			count,
		} = getObfuscatedViewOptionValue(this.config);
		const pickedEntries = this.getSampledEntries(count);
		const obfuscatedItems: ObfuscatedItem[] = [];

		for (let i = 0; i < pickedEntries.length; i++) {
			const entry = pickedEntries[i];
			const safeAnswer = resolveHintValue(this.app, entry, answer);
			const rawReadings =
				resolveHintValue(this.app, entry, readings) ?? "-,-,-,-";
			const safeReadings =
				!rawReadings.startsWith("app://") &&
				rawReadings.split(",").length > 4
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

		if (!this.isCurrentUpdate(token)) {
			return;
		}

		const { cardSize, ...scoreConfig } = this.getScoreConfig();
		batch(() => {
			this.metaSignal.value = {
				total: this.getAllEntries().length,
				seed: this.getSeed(),
				scoreConfig,
				cardSize,
			};
			this.itemsSignal.value = obfuscatedItems;
		});
	}
}
