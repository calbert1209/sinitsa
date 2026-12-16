import { TFile } from "obsidian";
import { createElement, render } from "preact";
import { StaticViewApp } from "../App";
import { BaseSinitsaView } from "../BaseSinitsaView";
import { createItemsSignal, Item } from "../store";
import { resolveHintValue } from "../utils";
import { getStaticViewOptionValue } from "../ViewOption";

export const StaticSampleViewType = "static-sample-view";

export class StaticSampleView extends BaseSinitsaView {
	readonly type = StaticSampleViewType;
	private readonly itemsSignal = createItemsSignal<Item>();

	private onChangeScore = (
		index: number,
		file: TFile,
		d: number,
	): Promise<void> => this.updateItemScore(this.itemsSignal, index, file, d);

	public onload(): void {
		render(
			createElement(StaticViewApp, {
				itemsSignal: this.itemsSignal,
				onChangeScore: this.onChangeScore,
				onClickItem: this.onClickItem,
			}),
			this.containerEl,
		);
	}

	public async onDataUpdated(): Promise<void> {
		const token = this.nextUpdateToken();
		const { hint1, hint2, hint3 } = getStaticViewOptionValue(this.config);
		const entries = this.getAllEntries();
		const items: Item[] = [];

		for (let i = 0; i < entries.length; i++) {
			const entry = entries[i];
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
