import type { BasesPropertyId } from "obsidian";
import {
	baseViewOptions,
	countSliderOption,
	getObfuscatedViewOptionValue,
	getRandomViewOptionValue,
	getScoreViewOptions,
	getSinitsaViewOptions,
	getStaticViewOptionValue,
	isPreferLowScores,
	obfuscatedViewOptions,
	scoreViewOptions,
} from "./index";
import { createMockConfig } from "../../test/factories";

describe("ViewOption definitions", () => {
	test("baseViewOptions exposes hint1, hint2, hint3, limit, and scoreViewOptions", () => {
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
			{
				type: "text",
				displayName: "Limit (0 = all)",
				key: "limit",
				default: "0",
			},
			...scoreViewOptions,
		]);
	});

	test("countSliderOption exposes count slider bounds and defaults", () => {
		expect(countSliderOption).toEqual({
			type: "slider",
			displayName: "Count",
			key: "count",
			default: 5,
			min: 1,
			max: 50,
			step: 1,
		});
	});

	test("obfuscatedViewOptions exposes answer, readings, Revealed character, and scoreViewOptions", () => {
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
			},
			{
				type: "dropdown",
				displayName: "Revealed character",
				key: "index",
				default: "0",
				options: {
					"0": "1st",
					"1": "2nd",
					"2": "3rd",
					"3": "4th",
				},
			},
			...scoreViewOptions,
		]);
	});
});

describe("getSinitsaViewOptions / getRandomViewOptionValue / getStaticViewOptionValue", () => {
	test("getRandomViewOptionValue aliases getSinitsaViewOptions", () => {
		expect(getRandomViewOptionValue).toBe(getSinitsaViewOptions);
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
		});
	});

	test("getStaticViewOptionValue returns hint1, hint2, hint3 without count", () => {
		const config = createMockConfig({
			hint1: "note.kanji" as BasesPropertyId,
			hint2: "note.reading" as BasesPropertyId,
			hint3: "note.meaning" as BasesPropertyId,
			count: 12,
		});

		const result = getStaticViewOptionValue(config);
		expect(result).toEqual({
			hint1: "note.kanji",
			hint2: "note.reading",
			hint3: "note.meaning",
		});
		expect("count" in result).toBe(false);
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

	test("falls back to 5 when count is NaN and clamps out-of-range values to [1, 50]", () => {
		expect(
			getSinitsaViewOptions(createMockConfig({ count: "not-a-number" })).count,
		).toBe(5);
		expect(
			getSinitsaViewOptions(createMockConfig({ count: "" })).count,
		).toBe(5);
		expect(
			getSinitsaViewOptions(createMockConfig({ count: 0 })).count,
		).toBe(1);
		expect(
			getSinitsaViewOptions(createMockConfig({ count: -10 })).count,
		).toBe(1);
		expect(
			getSinitsaViewOptions(createMockConfig({ count: 25 })).count,
		).toBe(25);
		expect(
			getSinitsaViewOptions(createMockConfig({ count: "100" })).count,
		).toBe(50);
	});

	test("getStaticViewOptionValue parses optional positive limit and omits 0/invalid", () => {
		expect(
			getStaticViewOptionValue(createMockConfig({ limit: "0" })).limit,
		).toBeUndefined();
		expect(
			getStaticViewOptionValue(createMockConfig({ limit: "-5" })).limit,
		).toBeUndefined();
		expect(
			getStaticViewOptionValue(createMockConfig({ limit: "abc" })).limit,
		).toBeUndefined();
		expect(
			getStaticViewOptionValue(createMockConfig({ limit: "15" })).limit,
		).toBe(15);
	});
});

describe(getObfuscatedViewOptionValue.name, () => {
	test("returns default values when config keys are unset", () => {
		const config = createMockConfig();

		expect(getObfuscatedViewOptionValue(config)).toEqual({
			answer: "file.basename",
			readings: undefined,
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

	test("falls back to 0 when index is invalid", () => {
		expect(
			getObfuscatedViewOptionValue(createMockConfig({ index: "9" })).index,
		).toBe(0);
		expect(
			getObfuscatedViewOptionValue(createMockConfig({ index: "invalid" })).index,
		).toBe(0);
		expect(
			getObfuscatedViewOptionValue(createMockConfig({ index: "toString" })).index,
		).toBe(0);
	});

	test("falls back to 5 when count is NaN and clamps out-of-range values to [1, 50]", () => {
		expect(
			getObfuscatedViewOptionValue(createMockConfig({ count: "abc" })).count,
		).toBe(5);
		expect(
			getObfuscatedViewOptionValue(createMockConfig({ count: 0 })).count,
		).toBe(1);
		expect(
			getObfuscatedViewOptionValue(createMockConfig({ count: 99 })).count,
		).toBe(50);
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

describe("getScoreViewOptions", () => {
	test("scoreViewOptions includes preferLowScores toggle defaulting to false", () => {
		const option = scoreViewOptions.find(
			(o) => "key" in o && o.key === "preferLowScores",
		);
		expect(option).toEqual({
			type: "toggle",
			displayName: "Prefer low scores",
			key: "preferLowScores",
			default: false,
		});
		expect(isPreferLowScores(undefined)).toBe(false);
		expect(isPreferLowScores(createMockConfig())).toBe(false);
		expect(
			isPreferLowScores(createMockConfig({ preferLowScores: true })),
		).toBe(true);
	});

	test("returns defaults when score options are unset", () => {
		expect(getScoreViewOptions(createMockConfig())).toEqual({
			scoreProperty: "score",
			min: 0,
			max: 100,
			smallStep: 1,
			largeStep: 5,
			cardSize: "compact",
		});
	});

	test("parses custom scoreProperty (stripping note. prefix), negative/custom range, steps, and cardSize", () => {
		const config = createMockConfig({
			scoreProperty: "note.mastery",
			scoreMin: "-10",
			scoreMax: "20",
			smallStep: "2",
			largeStep: "10",
			cardSize: "large",
		});

		expect(getScoreViewOptions(config)).toEqual({
			scoreProperty: "mastery",
			min: -10,
			max: 20,
			smallStep: 2,
			largeStep: 10,
			cardSize: "large",
		});
	});

	test("falls back safely for empty property, max <= min, non-finite numbers, non-positive steps, and invalid cardSize", () => {
		expect(
			getScoreViewOptions(
				createMockConfig({
					scoreProperty: "   ",
					scoreMin: "50",
					scoreMax: "10",
					smallStep: "0",
					largeStep: "-5",
					cardSize: "huge",
				}),
			),
		).toEqual({
			scoreProperty: "score",
			min: 0,
			max: 100,
			smallStep: 1,
			largeStep: 5,
			cardSize: "compact",
		});

		expect(
			getScoreViewOptions(
				createMockConfig({
					scoreProperty: "note.",
					scoreMin: "abc",
					scoreMax: "xyz",
					smallStep: "NaN",
					largeStep: "",
				}),
			),
		).toEqual({
			scoreProperty: "score",
			min: 0,
			max: 100,
			smallStep: 1,
			largeStep: 5,
			cardSize: "compact",
		});
	});
});
