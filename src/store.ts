import { Signal, signal } from "@preact/signals";
import { TFile } from "obsidian";

export type BaseItem = {
	score: number;
	file: TFile;
};

export type SlideContent =
	| { kind: "text"; text: string }
	| { kind: "image"; src: string; alt: string }
	| { kind: "missing-image"; path: string }
	| { kind: "rich"; text: string; render: (el: HTMLElement) => void };

export type Slide = {
	label: string;
	content: SlideContent;
};

export type Item = BaseItem & {
	slides: Slide[];
};

export type ObfuscatedItem = {
	readings: string | undefined;
	answer: string | undefined;
	index: 0 | 1 | 2 | 3;
} & BaseItem;

export type ScoreConfig = {
	min: number;
	max: number;
	smallStep: number;
	largeStep: number;
};

export type ViewMeta = {
	total: number;
	seed: number;
	scoreConfig?: ScoreConfig;
	cardSize?: "compact" | "large";
};

export type ViewState<T extends BaseItem> = {
	items: T[];
	total: number;
	seed: number;
};

export const createItemsSignal = <T extends BaseItem>(): Signal<T[]> =>
	signal<T[]>([]);

export const createViewMetaSignal = (): Signal<ViewMeta> =>
	signal<ViewMeta>({ total: 0, seed: 0 });

export const createViewStateSignal = <
	T extends BaseItem,
>(): Signal<ViewState<T>> =>
	signal<ViewState<T>>({ items: [], total: 0, seed: 0 });
