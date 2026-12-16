import { BasesPropertyId, BasesViewConfig, ViewOption } from "obsidian";

type ViewOptionKey = "hint1" | "hint2" | "hint3" | "count";

export type StaticSinitsaViewOptions = {
	hint1: BasesPropertyId;
	hint2: BasesPropertyId | undefined;
	hint3: BasesPropertyId | undefined;
};

type SinitsaViewOptions = StaticSinitsaViewOptions & {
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

const DEFAULT_COUNT = 5;
const MIN_COUNT = 1;
const MAX_COUNT = 20;

function parseCount(raw: unknown): number {
	const parsed = Number.parseInt(String(raw ?? DEFAULT_COUNT), 10);
	if (Number.isNaN(parsed)) {
		return DEFAULT_COUNT;
	}
	return Math.min(MAX_COUNT, Math.max(MIN_COUNT, parsed));
}

export const getStaticViewOptionValue = (
	config: BasesViewConfig,
): StaticSinitsaViewOptions => {
	return {
		hint1: (config.get(viewOption.hint1) ??
			"file.basename") as BasesPropertyId,
		hint2: (config.get(viewOption.hint2) as BasesPropertyId) ?? undefined,
		hint3: (config.get(viewOption.hint3) as BasesPropertyId) ?? undefined,
	};
};

export const getSinitsaViewOptions = (
	config: BasesViewConfig,
): SinitsaViewOptions => {
	return {
		...getStaticViewOptionValue(config),
		count: parseCount(config.get(viewOption.count)),
	};
};

export const getRandomViewOptionValue = getSinitsaViewOptions;

const indexMap: Record<"0" | "1" | "2" | "3", 0 | 1 | 2 | 3> = {
	"0": 0,
	"1": 1,
	"2": 2,
	"3": 3,
};

export const getObfuscatedViewOptionValue = (
	config: BasesViewConfig,
): ObfuscatedViewOptions => {
	const rawIndex = String(
		config.get(obfuscatedViewOption.index) ?? "0",
	) as keyof typeof indexMap;
	const index = Object.prototype.hasOwnProperty.call(indexMap, rawIndex)
		? indexMap[rawIndex]
		: 0;

	return {
		answer: (config.get(obfuscatedViewOption.answer) ??
			"file.basename") as BasesPropertyId,
		readings:
			(config.get(obfuscatedViewOption.readings) as
				| BasesPropertyId
				| undefined) ?? undefined,
		index,
		count: parseCount(config.get(viewOption.count)),
	};
};
