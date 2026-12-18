import { BasesPropertyId, BasesViewConfig, ViewOption } from "obsidian";

type ViewOptionKey = "hint1" | "hint2" | "hint3" | "count" | "limit";

type ScoreViewOptionKey =
	| "scoreProperty"
	| "scoreMin"
	| "scoreMax"
	| "smallStep"
	| "largeStep"
	| "cardSize"
	| "preferLowScores";

export type CardSize = "compact" | "large";

export type ScoreViewOptions = {
	scoreProperty: string;
	min: number;
	max: number;
	smallStep: number;
	largeStep: number;
	cardSize: CardSize;
};

export type StaticSinitsaViewOptions = {
	hint1: BasesPropertyId;
	hint2: BasesPropertyId | undefined;
	hint3: BasesPropertyId | undefined;
	limit?: number;
};

type SinitsaViewOptions = StaticSinitsaViewOptions & {
	count: number;
};

const viewOption: Record<ViewOptionKey, ViewOptionKey> = {
	hint1: "hint1",
	hint2: "hint2",
	hint3: "hint3",
	count: "count",
	limit: "limit",
};

const scoreViewOption: Record<ScoreViewOptionKey, ScoreViewOptionKey> = {
	scoreProperty: "scoreProperty",
	scoreMin: "scoreMin",
	scoreMax: "scoreMax",
	smallStep: "smallStep",
	largeStep: "largeStep",
	cardSize: "cardSize",
	preferLowScores: "preferLowScores",
};

type ObfuscatedViewOptionKey = "readings" | "answer" | "index" | "count";

const obfuscatedViewOption: Record<
	ObfuscatedViewOptionKey,
	ObfuscatedViewOptionKey
> = {
	answer: "answer",
	readings: "readings",
	index: "index",
	count: "count",
};

type ObfuscatedViewOptions = {
	answer: BasesPropertyId;
	readings: BasesPropertyId | undefined;
	index: 0 | 1 | 2 | 3;
	count: number;
};

export const scoreViewOptions: ViewOption[] = [
	{
		type: "text",
		displayName: "Score property",
		key: scoreViewOption.scoreProperty,
		default: "score",
	},
	{
		type: "text",
		displayName: "Score min",
		key: scoreViewOption.scoreMin,
		default: "0",
	},
	{
		type: "text",
		displayName: "Score max",
		key: scoreViewOption.scoreMax,
		default: "100",
	},
	{
		type: "text",
		displayName: "Small step",
		key: scoreViewOption.smallStep,
		default: "1",
	},
	{
		type: "text",
		displayName: "Large step",
		key: scoreViewOption.largeStep,
		default: "5",
	},
	{
		type: "dropdown",
		displayName: "Card size",
		key: scoreViewOption.cardSize,
		default: "compact",
		options: {
			compact: "Compact",
			large: "Large",
		},
	},
	{
		type: "toggle",
		displayName: "Prefer low scores",
		key: scoreViewOption.preferLowScores,
		default: false,
	},
];

/**
 * Configuration options for the random sample view component.
 *
 * Defines the available view options including:
 * - A property selector to determine which property to display
 * - A count slider to control the number of random samples (1-50)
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
	{
		type: "text",
		displayName: "Limit (0 = all)",
		key: viewOption.limit,
		default: "0",
	},
	...scoreViewOptions,
];

export const countSliderOption: ViewOption = {
	type: "slider",
	displayName: "Count",
	key: viewOption.count,
	default: 5,
	min: 1,
	max: 50,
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
		displayName: "Revealed character",
		key: obfuscatedViewOption.index,
		default: "0",
		options: {
			"0": "1st",
			"1": "2nd",
			"2": "3rd",
			"3": "4th",
		},
	},
	...scoreViewOptions,
];

const DEFAULT_COUNT = 5;
const MIN_COUNT = 1;
const MAX_COUNT = 50;

const DEFAULT_SCORE_PROPERTY = "score";
const DEFAULT_SCORE_MIN = 0;
const DEFAULT_SCORE_MAX = 100;
const DEFAULT_SMALL_STEP = 1;
const DEFAULT_LARGE_STEP = 5;

function parseCount(raw: unknown): number {
	const parsed = Number.parseInt(String(raw ?? DEFAULT_COUNT), 10);
	if (Number.isNaN(parsed)) {
		return DEFAULT_COUNT;
	}
	return Math.min(MAX_COUNT, Math.max(MIN_COUNT, parsed));
}

function parseFiniteNumber(raw: unknown, fallback: number): number {
	if (typeof raw === "number") {
		return Number.isFinite(raw) ? raw : fallback;
	}
	if (typeof raw === "string") {
		const trimmed = raw.trim();
		if (trimmed === "") {
			return fallback;
		}
		const parsed = Number(trimmed);
		return Number.isFinite(parsed) ? parsed : fallback;
	}
	return fallback;
}

function parsePositiveNumber(raw: unknown, fallback: number): number {
	const parsed = parseFiniteNumber(raw, fallback);
	return parsed > 0 ? parsed : fallback;
}

function parseLimit(raw: unknown): number | undefined {
	if (raw === undefined || raw === null) {
		return undefined;
	}
	const trimmed = String(raw).trim();
	if (trimmed === "") {
		return undefined;
	}
	const parsed = Number.parseInt(trimmed, 10);
	if (Number.isNaN(parsed) || parsed <= 0) {
		return undefined;
	}
	return parsed;
}

function parseScoreProperty(raw: unknown): string {
	if (typeof raw !== "string") {
		return DEFAULT_SCORE_PROPERTY;
	}
	const stripped = raw.trim().replace(/^note\./, "");
	return stripped === "" ? DEFAULT_SCORE_PROPERTY : stripped;
}

function parseCardSize(raw: unknown): CardSize {
	return raw === "large" ? "large" : "compact";
}

export const isPreferLowScores = (
	config: BasesViewConfig | undefined,
): boolean => Boolean(config?.get(scoreViewOption.preferLowScores));

export const getScoreViewOptions = (
	config: BasesViewConfig | undefined,
): ScoreViewOptions => {
	const parsedMin = parseFiniteNumber(
		config?.get(scoreViewOption.scoreMin),
		DEFAULT_SCORE_MIN,
	);
	const parsedMax = parseFiniteNumber(
		config?.get(scoreViewOption.scoreMax),
		DEFAULT_SCORE_MAX,
	);
	const hasValidRange = parsedMax > parsedMin;

	return {
		scoreProperty: parseScoreProperty(
			config?.get(scoreViewOption.scoreProperty),
		),
		min: hasValidRange ? parsedMin : DEFAULT_SCORE_MIN,
		max: hasValidRange ? parsedMax : DEFAULT_SCORE_MAX,
		smallStep: parsePositiveNumber(
			config?.get(scoreViewOption.smallStep),
			DEFAULT_SMALL_STEP,
		),
		largeStep: parsePositiveNumber(
			config?.get(scoreViewOption.largeStep),
			DEFAULT_LARGE_STEP,
		),
		cardSize: parseCardSize(config?.get(scoreViewOption.cardSize)),
	};
};

export const getStaticViewOptionValue = (
	config: BasesViewConfig,
): StaticSinitsaViewOptions => {
	const limit = parseLimit(config.get(viewOption.limit));
	const options: StaticSinitsaViewOptions = {
		hint1: (config.get(viewOption.hint1) ??
			"file.basename") as BasesPropertyId,
		hint2: (config.get(viewOption.hint2) as BasesPropertyId) ?? undefined,
		hint3: (config.get(viewOption.hint3) as BasesPropertyId) ?? undefined,
	};
	if (limit !== undefined) {
		options.limit = limit;
	}
	return options;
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
