import { effect } from "@preact/signals";
import {
	createItemsSignal,
	createViewMetaSignal,
	createViewStateSignal,
	Item,
	ObfuscatedItem,
} from "./store";
import { createMockFile } from "../test/factories";

describe("createItemsSignal", () => {
	test("starts as an empty array", () => {
		const itemsSignal = createItemsSignal<Item>();
		const obfuscatedSignal = createItemsSignal<ObfuscatedItem>();

		expect(itemsSignal.value).toEqual([]);
		expect(obfuscatedSignal.value).toEqual([]);
	});

	test("updating an Item signal notifies subscribers and stores typed Item values", () => {
		const itemsSignal = createItemsSignal<Item>();
		const snapshots: Item[][] = [];
		const dispose = effect(() => {
			snapshots.push(itemsSignal.value);
		});

		const nextItems: Item[] = [
			{
				slides: [
					{ label: "Hint 1", content: { kind: "text", text: "漢字" } },
					{ label: "Hint 2", content: { kind: "text", text: "かんじ" } },
				],
				score: 42,
				file: createMockFile("notes/kanji.md"),
			},
		];

		itemsSignal.value = nextItems;

		dispose();

		expect(snapshots).toEqual([[], nextItems]);
		expect(itemsSignal.value).toEqual(nextItems);
	});

	test("updating an ObfuscatedItem signal notifies subscribers and stores typed ObfuscatedItem values", () => {
		const obfuscatedSignal = createItemsSignal<ObfuscatedItem>();
		const snapshots: ObfuscatedItem[][] = [];
		const dispose = effect(() => {
			snapshots.push(obfuscatedSignal.value);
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

		obfuscatedSignal.value = nextItems;

		dispose();

		expect(snapshots).toEqual([[], nextItems]);
		expect(obfuscatedSignal.value).toEqual(nextItems);
	});

	test("two created signals are independent and do not interfere", () => {
		const signalA = createItemsSignal<Item>();
		const signalB = createItemsSignal<Item>();

		const snapshotsA: Item[][] = [];
		const snapshotsB: Item[][] = [];
		const disposeA = effect(() => {
			snapshotsA.push(signalA.value);
		});
		const disposeB = effect(() => {
			snapshotsB.push(signalB.value);
		});

		const itemsA: Item[] = [
			{
				slides: [
					{ label: "Hint 1", content: { kind: "text", text: "言葉" } },
					{ label: "Hint 3", content: { kind: "text", text: "word" } },
				],
				score: 80,
				file: createMockFile("notes/kotoba.md"),
			},
		];
		const itemsB: Item[] = [
			{
				slides: [
					{ label: "Hint 1", content: { kind: "text", text: "鳥" } },
					{ label: "Hint 2", content: { kind: "text", text: "とり" } },
					{ label: "Hint 3", content: { kind: "text", text: "bird" } },
				],
				score: 50,
				file: createMockFile("notes/tori.md"),
			},
		];

		signalA.value = itemsA;

		expect(signalA.value).toEqual(itemsA);
		expect(signalB.value).toEqual([]);
		expect(snapshotsA).toEqual([[], itemsA]);
		expect(snapshotsB).toEqual([[]]);

		signalB.value = itemsB;

		disposeA();
		disposeB();

		expect(signalA.value).toEqual(itemsA);
		expect(signalB.value).toEqual(itemsB);
		expect(snapshotsA).toEqual([[], itemsA]);
		expect(snapshotsB).toEqual([[], itemsB]);
	});
});

describe("createViewMetaSignal", () => {
	test("starts with total 0 and seed 0 and updates independently", () => {
		const metaA = createViewMetaSignal();
		const metaB = createViewMetaSignal();

		expect(metaA.value).toEqual({ total: 0, seed: 0 });
		expect(metaB.value).toEqual({ total: 0, seed: 0 });

		metaA.value = { total: 12, seed: 1977 };

		expect(metaA.value).toEqual({ total: 12, seed: 1977 });
		expect(metaB.value).toEqual({ total: 0, seed: 0 });
	});
});

describe("createViewStateSignal", () => {
	test("starts with empty items, total 0, and seed 0", () => {
		const stateSignal = createViewStateSignal<Item>();

		expect(stateSignal.value).toEqual({ items: [], total: 0, seed: 0 });
	});

	test("updates items, total, and seed and notifies subscribers", () => {
		const stateSignal = createViewStateSignal<Item>();
		const snapshots: Array<{ items: Item[]; total: number; seed: number }> =
			[];
		const dispose = effect(() => {
			snapshots.push(stateSignal.value);
		});

		const nextState = {
			items: [
				{
					slides: [
						{ label: "Hint 1", content: { kind: "text" as const, text: "空" } },
					],
					score: 30,
					file: createMockFile("notes/sora.md"),
				},
			],
			total: 5,
			seed: 4242,
		};

		stateSignal.value = nextState;
		dispose();

		expect(snapshots).toEqual([
			{ items: [], total: 0, seed: 0 },
			nextState,
		]);
		expect(stateSignal.value).toEqual(nextState);
	});
});
