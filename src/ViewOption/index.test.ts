import type { BasesPropertyId } from "obsidian";
import {
	baseViewOptions,
	countSliderOption,
	getObfuscatedViewOptionValue,
	getRandomViewOptionValue,
	getSinitsaViewOptions,
	getStaticViewOptionValue,
	obfuscatedViewOptions,
} from "./index";
import { createMockConfig } from "../../test/factories";

describe("ViewOption definitions", () => {
	test("baseViewOptions exposes hint1, hint2, and hint3 property options", () => {
		expect(baseViewOptions).toEqual([
			{
				type: "property",
				displayName: "Hint 1",
				key: "hint1",
				default: "file.basename",
			},
			{
				type: "property",
				displayName: "Hint 2",
				key: "hint2",
			},
			{
				type: "property",
				displayName: "Hint 3",
				key: "hint3",
			},
		]);
	});

	test("countSliderOption exposes count slider bounds and defaults", () => {
		expect(countSliderOption).toEqual({
			type: "slider",
			displayName: "Count",
			key: "count",
			default: 5,
			min: 1,
			max: 20,
			step: 1,
		});
	});

	test("obfuscatedViewOptions exposes answer, readings, and index options", () => {
		expect(obfuscatedViewOptions).toEqual([
			{
				type: "property",
				displayName: "Answer",
				key: "answer",
				default: "file.basename",
			},
			{
				type: "property",
				displayName: "Readings",
				key: "readings",
				default: "-,-,-,-",
			},
			{
				type: "dropdown",
				displayName: "Revealed Char Index",
				key: "index",
				default: "0",
				options: {
					"0": "0",
					"1": "1",
					"2": "2",
					"3": "3",
				},
			},
		]);
	});
});

describe("getSinitsaViewOptions / getRandomViewOptionValue / getStaticViewOptionValue", () => {
	test("getRandomViewOptionValue and getStaticViewOptionValue alias getSinitsaViewOptions", () => {
		expect(getRandomViewOptionValue).toBe(getSinitsaViewOptions);
		expect(getStaticViewOptionValue).toBe(getSinitsaViewOptions);
	});

	test("returns default values when config keys are unset", () => {
		const config = createMockConfig();

		expect(getSinitsaViewOptions(config)).toEqual({
			hint1: "file.basename",
			hint2: undefined,
			hint3: undefined,
			count: 5,
		});
		expect(getRandomViewOptionValue(config)).toEqual({
			hint1: "file.basename",
			hint2: undefined,
			hint3: undefined,
			count: 5,
		});
		expect(getStaticViewOptionValue(config)).toEqual({
			hint1: "file.basename",
			hint2: undefined,
			hint3: undefined,
			count: 5,
		});
	});

	test("returns custom configured values and parses count as base-10 integer", () => {
		const config = createMockConfig({
			hint1: "note.kanji" as BasesPropertyId,
			hint2: "note.reading" as BasesPropertyId,
			hint3: "note.meaning" as BasesPropertyId,
			count: "08",
		});

		expect(getSinitsaViewOptions(config)).toEqual({
			hint1: "note.kanji",
			hint2: "note.reading",
			hint3: "note.meaning",
			count: 8,
		});
	});

	test("handles numeric count values via base-10 parsing", () => {
		const config = createMockConfig({
			hint1: "note.front" as BasesPropertyId,
			count: 15,
		});

		expect(getSinitsaViewOptions(config)).toEqual({
			hint1: "note.front",
			hint2: undefined,
			hint3: undefined,
			count: 15,
		});
	});
});

describe(getObfuscatedViewOptionValue.name, () => {
	test("returns default values when config keys are unset", () => {
		const config = createMockConfig();

		expect(getObfuscatedViewOptionValue(config)).toEqual({
			answer: "file.basename",
			readings: "-,-,-,-",
			index: 0,
			count: 5,
		});
	});

	test.each([
		["0", 0],
		["1", 1],
		["2", 2],
		["3", 3],
	] as const)('maps index "%s" to %i', (rawIndex, expectedIndex) => {
		const config = createMockConfig({
			index: rawIndex,
		});

		expect(getObfuscatedViewOptionValue(config).index).toBe(expectedIndex);
	});

	test("returns custom answer, readings, index, and base-10 parsed count", () => {
		const config = createMockConfig({
			answer: "note.word" as BasesPropertyId,
			readings: "note.readings" as BasesPropertyId,
			index: "2",
			count: "09",
		});

		expect(getObfuscatedViewOptionValue(config)).toEqual({
			answer: "note.word",
			readings: "note.readings",
			index: 2,
			count: 9,
		});
	});
});
