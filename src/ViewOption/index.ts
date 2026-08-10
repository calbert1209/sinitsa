import { BasesPropertyId, BasesViewConfig, ViewOption } from "obsidian";

type ViewOptionKey = "hint1" | "hint2" | "hint3" | "count";

type SinitsaViewOptions = {
	hint1: BasesPropertyId;
	hint2: BasesPropertyId | undefined;
	hint3: BasesPropertyId | undefined;
	count: number;
};

const viewOption: Record<ViewOptionKey, ViewOptionKey> = {
	hint1: "hint1",
	hint2: "hint2",
	hint3: "hint3",
	count: "count",
};

type ObfuscatedViewOptionKey = "readings" | "answer" | "index" | "count";

const obfuscatedViewOption: Record<ObfuscatedViewOptionKey, ObfuscatedViewOptionKey> = {
	answer: "answer",
	readings: "readings",
	index: "index",
	count: "count",
}

type ObfuscatedViewOptions = {
	answer: BasesPropertyId;
	readings: BasesPropertyId | undefined;
	index: 0 | 1 | 2 | 3;
	count: number;
};

/**
 * Configuration options for the random sample view component.
 *
 * Defines the available view options including:
 * - A property selector to determine which property to display
 * - A count slider to control the number of random samples (1-20)
 *
 * @remarks
 * The update frequency options range from immediate updates (ephemeral) to manual updates (constant).
 *
 * @see {@link ViewOption} for the structure of individual view options
 */
export const baseViewOptions: ViewOption[] = [
	{
		type: "property",
		displayName: "Hint 1",
		key: viewOption.hint1,
		default: "file.basename",
	},
	{
		type: "property",
		displayName: "Hint 2",
		key: viewOption.hint2,
	},
	{
		type: "property",
		displayName: "Hint 3",
		key: viewOption.hint3,
	},
];

export const countSliderOption: ViewOption = {
	type: "slider",
	displayName: "Count",
	key: viewOption.count,
	default: 5,
	min: 1,
	max: 20,
	step: 1,
};

export const obfuscatedViewOptions: ViewOption[] = [
	{
		type: "property",
		displayName: "Answer",
		key: obfuscatedViewOption.answer,
		default: "file.basename",
	},
	{
		type: "property",
		displayName: "Readings",
		key: obfuscatedViewOption.readings,
		default: "-,-,-,-",
	},
	{
		type: "dropdown",
		displayName: "Revealed Char Index",
		key: obfuscatedViewOption.index,
		default: "0",
		options: {
			"0": "0",
			"1": "1",
			"2": "2",
			"3": "3",
		},
	},
];

export const getRandomViewOptionValue = (
	config: BasesViewConfig,
): SinitsaViewOptions => {
	return {
		hint1: (config.get(viewOption.hint1) ??
			"file.basename") as BasesPropertyId,
		hint2: (config.get(viewOption.hint2) as BasesPropertyId) ?? undefined,
		hint3: (config.get(viewOption.hint3) as BasesPropertyId) ?? undefined,
		count: parseInt((config.get(viewOption.count) as string) ?? "10", 10),
	};
};

const indexMap: Record<"0" | "1" | "2" | "3", 0 | 1 | 2 | 3> = {
	"0": 0,
	"1": 1,
	"2": 2,
	"3": 3,
};

export const getObfuscatedViewOptionValue = (
	config: BasesViewConfig,
): ObfuscatedViewOptions => {
	return {
		answer: (config.get(viewOption.hint1) ??
			"file.basename") as BasesPropertyId,
		readings: (config.get(obfuscatedViewOption.readings) ??
			"-,-,-,-") as BasesPropertyId,
		index: indexMap[(config.get(obfuscatedViewOption.index) as "0" | "1" | "2" | "3") ?? "0"],
		count: parseInt((config.get(viewOption.count) as string) ?? "10", 10),
	};
};

export const getStaticViewOptionValue = (
	config: BasesViewConfig,
): SinitsaViewOptions => {
	return {
		hint1: (config.get(viewOption.hint1) ??
			"file.basename") as BasesPropertyId,
		hint2: (config.get(viewOption.hint2) as BasesPropertyId) ?? undefined,
		hint3: (config.get(viewOption.hint3) as BasesPropertyId) ?? undefined,
		count: parseInt((config.get(viewOption.count) as string) ?? "10", 10),
	};
};
