import { effect } from "@preact/signals";
import {
	Item,
	ObfuscatedItem,
	obfuscatedItemsSignal,
	randomItemsSignal,
	staticItemsSignal,
} from "./store";
import { createMockFile } from "../test/factories";

describe("store signals", () => {
	test("randomItemsSignal, staticItemsSignal, and obfuscatedItemsSignal start as empty arrays", () => {
		expect(randomItemsSignal.value).toEqual([]);
		expect(staticItemsSignal.value).toEqual([]);
		expect(obfuscatedItemsSignal.value).toEqual([]);
	});

	test("updating randomItemsSignal notifies subscribers and stores typed Item values", () => {
		const snapshots: Item[][] = [];
		const dispose = effect(() => {
			snapshots.push(randomItemsSignal.value);
		});

		const nextItems: Item[] = [
			{
				hint1: "漢字",
				hint2: "かんじ",
				hint3: undefined,
				score: 42,
				file: createMockFile("notes/kanji.md"),
			},
		];

		randomItemsSignal.value = nextItems;

		dispose();

		expect(snapshots).toEqual([[], nextItems]);
		expect(randomItemsSignal.value).toEqual(nextItems);
	});

	test("updating staticItemsSignal notifies subscribers and stores typed Item values", () => {
		const snapshots: Item[][] = [];
		const dispose = effect(() => {
			snapshots.push(staticItemsSignal.value);
		});

		const nextItems: Item[] = [
			{
				hint1: "言葉",
				hint2: undefined,
				hint3: "word",
				score: 80,
				file: createMockFile("notes/kotoba.md"),
			},
		];

		staticItemsSignal.value = nextItems;

		dispose();

		expect(snapshots).toEqual([[], nextItems]);
		expect(staticItemsSignal.value).toEqual(nextItems);
	});

	test("updating obfuscatedItemsSignal notifies subscribers and stores typed ObfuscatedItem values", () => {
		const snapshots: ObfuscatedItem[][] = [];
		const dispose = effect(() => {
			snapshots.push(obfuscatedItemsSignal.value);
		});

		const nextItems: ObfuscatedItem[] = [
			{
				readings: "あ,い,う,え",
				answer: "答え",
				index: 2,
				score: 65,
				file: createMockFile("notes/kotae.md"),
			},
		];

		obfuscatedItemsSignal.value = nextItems;

		dispose();

		expect(snapshots).toEqual([[], nextItems]);
		expect(obfuscatedItemsSignal.value).toEqual(nextItems);
	});
});
