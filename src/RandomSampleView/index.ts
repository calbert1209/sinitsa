import { batch } from "@preact/signals";
import { TFile } from "obsidian";
import { createElement, render } from "preact";
import { RandomViewApp } from "../App";
import { BaseSinitsaView } from "../BaseSinitsaView";
import {
	createItemsSignal,
	createViewMetaSignal,
	Item,
	Slide,
} from "../store";
import { resolveSlide } from "../utils";
import { getRandomViewOptionValue } from "../ViewOption";

export const RandomSampleViewType = "random-sample-view";

export class RandomSampleView extends BaseSinitsaView {
	readonly type = RandomSampleViewType;
	private readonly itemsSignal = createItemsSignal<Item>();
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
			createElement(RandomViewApp, {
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
		const { hint1, hint2, hint3, count } = getRandomViewOptionValue(
			this.config,
		);
		const pickedEntries = this.getSampledEntries(count);
		const items: Item[] = [];

		for (let i = 0; i < pickedEntries.length; i++) {
			const entry = pickedEntries[i];
			const slides = [hint1, hint2, hint3]
				.map((propId) => {
					if (!propId) return undefined;
					const label = this.config.getDisplayName(propId) ?? propId;
					return resolveSlide(this.app, entry, propId, label);
				})
				.filter((slide): slide is Slide => slide !== undefined);

			const score = await this.getScore(entry.file);

			items.push({
				slides,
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
			this.itemsSignal.value = items;
		});
	}
}
