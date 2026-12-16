import { TFile } from "obsidian";
import { createElement, render } from "preact";
import { RandomViewApp } from "../App";
import { BaseSinitsaView } from "../BaseSinitsaView";
import { createItemsSignal, Item } from "../store";
import { resolveHintValue } from "../utils";
import { getRandomViewOptionValue } from "../ViewOption";

export const RandomSampleViewType = "random-sample-view";

export class RandomSampleView extends BaseSinitsaView {
	readonly type = RandomSampleViewType;
	private readonly itemsSignal = createItemsSignal<Item>();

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
			createElement(RandomViewApp, {
				itemsSignal: this.itemsSignal,
				onChangeScore: this.onChangeScore,
				onClickItem: this.onClickItem,
				onShuffle: this.onShuffle,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const token = this.nextUpdateToken();
		const { hint1, hint2, hint3, count } = getRandomViewOptionValue(
			this.config,
		);
		const pickedEntries = this.getSampledEntries(count);
		const items: Item[] = [];

		for (let i = 0; i < pickedEntries.length; i++) {
			const entry = pickedEntries[i];
			const [safeHint1, safeHint2, safeHint3] = [
				hint1,
				hint2,
				hint3,
			].map((hint) => resolveHintValue(this.app, entry, hint));

			const score = await this.getScore(entry.file);

			items.push({
				hint1: safeHint1,
				hint2: safeHint2,
				hint3: safeHint3,
				score,
				file: entry.file,
			});
		}

		if (!this.isCurrentUpdate(token)) {
			return;
		}
		this.itemsSignal.value = items;
	}
}
