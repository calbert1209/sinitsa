// FROM: https://javascript.info/task/pseudo-random-generator

const MULTIPLIER = 16807;
const MODULUS = 2147483647;

function* pseudoRandom(seed: number) {
	let value = seed;

	while (true) {
		value = (value * MULTIPLIER) % MODULUS;
		yield value;
	}
}

function normalizeSeed(seed: number): number {
	return Number.isFinite(seed)
		? Math.floor(Math.abs(seed)) % (MODULUS - 1) || 1
		: 1;
}

/**
 * Generates an array of unique, deterministic, seeded random indices.
 *
 * @param {number} seed - The seed to ensure the result is repeatable.
 * @param {number} count - The number of unique indices to generate.
 * @param {number} limit - The exclusive maximum value for the indices (i.e., array length).
 * @returns {number[]} An array of unique indices.
 */
export function generateIndices(
	seed: number,
	count: number,
	limit: number
): number[] {
	if (
		!Number.isInteger(count) ||
		!Number.isInteger(limit) ||
		count < 0 ||
		limit < 0
	) {
		throw new Error("Count and limit must be non-negative integers.");
	}
	if (count > limit) {
		throw new Error("Count cannot be greater than the limit.");
	}

	const safeSeed = normalizeSeed(seed);
	const indices = new Set<number>();

	for (const x of pseudoRandom(safeSeed)) {
		if (indices.size >= count) {
			break;
		}

		const value = x % limit;
		if (!indices.has(value)) {
			indices.add(value);
		}
	}

	return Array.from(indices);
}

/**
 * Deterministically samples unique indices without replacement, weighted by `weights`.
 * Non-positive or non-finite weights are clamped to 1.
 *
 * @param {number} seed - The seed to ensure the result is repeatable.
 * @param {number} count - The number of unique indices to generate.
 * @param {number[]} weights - Positive weights for each candidate index.
 * @returns {number[]} An array of unique indices.
 */
export function generateWeightedIndices(
	seed: number,
	count: number,
	weights: number[]
): number[] {
	if (count <= 0 || weights.length === 0 || !Number.isFinite(count)) {
		return [];
	}

	const targetCount = Math.min(Math.floor(count), weights.length);
	if (targetCount <= 0) {
		return [];
	}

	const remaining = weights.map((w, index) => ({
		index,
		weight: Number.isFinite(w) && w > 0 ? w : 1,
	}));

	const rng = pseudoRandom(normalizeSeed(seed));
	// Warm up MINSTD so small seeds (e.g. 1..1000) don't bias the first draw toward 0.
	rng.next();
	rng.next();
	const result: number[] = [];

	for (let i = 0; i < targetCount; i++) {
		let totalWeight = 0;
		for (const item of remaining) {
			totalWeight += item.weight;
		}

		const nextVal = rng.next().value as number;
		const threshold = (nextVal / MODULUS) * totalWeight;

		let cumulative = 0;
		let chosenPos = remaining.length - 1;
		for (let j = 0; j < remaining.length; j++) {
			cumulative += remaining[j].weight;
			if (cumulative >= threshold) {
				chosenPos = j;
				break;
			}
		}

		result.push(remaining[chosenPos].index);
		remaining.splice(chosenPos, 1);
	}

	return result;
}
