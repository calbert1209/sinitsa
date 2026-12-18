import { batch } from "@preact/signals";
import { TFile } from "obsidian";
import { createElement, render } from "preact";
import { StaticViewApp } from "../App";
import { BaseSinitsaView } from "../BaseSinitsaView";
import {
	createItemsSignal,
	createViewMetaSignal,
	Item,
	Slide,
} from "../store";
import { resolveSlide } from "../utils";
import { getStaticViewOptionValue } from "../ViewOption";

export const StaticSampleViewType = "static-sample-view";

export class StaticSampleView extends BaseSinitsaView {
	readonly type = StaticSampleViewType;
	private readonly itemsSignal = createItemsSignal<Item>();
	private readonly metaSignal = createViewMetaSignal();

	private onChangeScore = (
		index: number,
		file: TFile,
		d: number,
	): Promise<void> => this.updateItemScore(this.itemsSignal, index, file, d);

	public onload(): void {
		render(
			createElement(StaticViewApp, {
				itemsSignal: this.itemsSignal,
				metaSignal: this.metaSignal,
				onChangeScore: this.onChangeScore,
				onClickItem: this.onClickItem,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const token = this.nextUpdateToken();
		const { hint1, hint2, hint3, limit } = getStaticViewOptionValue(
			this.config,
		);
		const allEntries = this.getAllEntries();
		const entries =
			limit && limit > 0 ? allEntries.slice(0, limit) : allEntries;
		const items: Item[] = [];

		for (let i = 0; i < entries.length; i++) {
			const entry = entries[i];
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
				total: allEntries.length,
				seed: this.getSeed(),
				scoreConfig,
				cardSize,
			};
			this.itemsSignal.value = items;
		});
	}
}
