import { signal } from "@preact/signals";
import { TFile } from "obsidian";

export type BaseItem = {
	score: number;
	file: TFile;
};

export type Item = {
	hint1: string | undefined;
	hint2: string | undefined;
	hint3: string | undefined;
} & BaseItem;

export type ObfuscatedItem = {
	readings: string | undefined;
	answer: string | undefined;
	index: 0 | 1 | 2 | 3;
} & BaseItem;

export const randomItemsSignal = signal<Item[]>([]);
export const staticItemsSignal = signal<Item[]>([]);
export const obfuscatedItemsSignal = signal<ObfuscatedItem[]>([]);
