import { generateIndices, generateWeightedIndices } from ".";

const testSeed = 256;

describe(`${generateIndices.name}`, () => {
	test("should return an array of numbers", async () => {
		const result = await generateIndices(256, 5, 10);
		expect(Array.isArray(result)).toBe(true);
		expect(result.every((n) => typeof n === "number")).toBe(true);
	});

	test("should return exact count of unique indices", async () => {
		const count = 5;
		const result = await generateIndices(testSeed, count, 10);
		expect(result.length).toBe(count);
		const uniqueResult = [...new Set(result)];
		expect(uniqueResult.length).toBe(count);
	});

	test("should return indices within the limit range", async () => {
		const limit = 10;
		const result = await generateIndices(testSeed, 5, limit);
		expect(result.every((n) => n >= 0 && n < limit)).toBe(true);
	});

	test("should return deterministic results for the same seed", async () => {
		const result1 = await generateIndices(testSeed, 5, 10);
		const result2 = await generateIndices(testSeed, 5, 10);
		expect(result1).toEqual(result2);
	});

	test("should return different results for different seeds", async () => {
		const result1 = await generateIndices(testSeed + 1, 5, 10);
		const result2 = await generateIndices(testSeed + 2, 5, 10);
		expect(result1).not.toEqual(result2);
	});

	test("should throw error when count exceeds limit", () => {
		expect(() => generateIndices(testSeed, 15, 10)).toThrow(
			"Count cannot be greater than the limit."
		);
	});

	test("should handle count equal to limit", async () => {
		const limit = 10;
		const result = await generateIndices(testSeed, limit, limit);
		expect(result.length).toBe(limit);
		const uniqueResult = [...new Set(result)];
		expect(uniqueResult.length).toBe(limit);
	});

	test("should handle count of 0", async () => {
		const result = await generateIndices(testSeed, 0, 10);
		expect(result.length).toBe(0);
	});

	test("should handle limit of 1", async () => {
		const result = await generateIndices(testSeed, 1, 1);
		expect(result).toEqual([0]);
	});

	test("should handle large limits", async () => {
		const limit = 1000;
		const count = 100;
		const result = await generateIndices(testSeed, count, limit);
		expect(result.length).toBe(count);
		expect(result.every((n) => n >= 0 && n < limit)).toBe(true);
	});

	test("should generate all possible indices when count equals limit", async () => {
		const limit = 5;
		const result = await generateIndices(testSeed, limit, limit);
		const sorted = [...result].sort((a, b) => a - b);
		expect(sorted).toEqual([0, 1, 2, 3, 4]);
	});

	test("should maintain consistent order for same seed", async () => {
		const result1 = await generateIndices(testSeed, 5, 10);
		const result2 = await generateIndices(testSeed, 5, 10);

		// Not only should the sets be equal, but the order should be identical
		for (let i = 0; i < result1.length; i++) {
			expect(result1[i]).toBe(result2[i]);
		}
	});

	test("should use MINSTD pseudo-random generator correctly", async () => {
		// Test that the generator produces deterministic sequences
		const result1 = await generateIndices(testSeed, 10, 100);
		const result2 = await generateIndices(testSeed, 10, 100);

		expect(result1).toEqual(result2);
		expect(result1.length).toBe(10);
	});

	test("should handle very small limits", async () => {
		const result = await generateIndices(testSeed, 2, 3);
		expect(result.length).toBe(2);
		expect(result.every((n) => n >= 0 && n < 3)).toBe(true);
	});

	test("should return empty array when count === 0 and limit === 0", () => {
		expect(generateIndices(testSeed, 0, 0)).toEqual([]);
	});

	test("should produce deterministic results for default seed 1977", () => {
		const first = generateIndices(1977, 5, 20);
		const second = generateIndices(1977, 5, 20);

		expect(first).toEqual(second);
		expect(first).toHaveLength(5);
		expect(new Set(first).size).toBe(5);
		expect(first.every((n) => n >= 0 && n < 20)).toBe(true);
	});

	test("should normalize seed 0 without looping infinitely", () => {
		const result = generateIndices(0, 5, 10);
		expect(result).toHaveLength(5);
		expect(new Set(result).size).toBe(5);
		expect(result.every((n) => Number.isInteger(n) && n >= 0 && n < 10)).toBe(
			true
		);
	});

	test("should normalize seed equal to MODULUS (2147483647) and its multiples", () => {
		const atModulus = generateIndices(2147483647, 5, 10);
		const atDoubleModulus = generateIndices(2147483647 * 2, 5, 10);
		const atModulusMinusOne = generateIndices(2147483646, 5, 10);

		for (const result of [atModulus, atDoubleModulus, atModulusMinusOne]) {
			expect(result).toHaveLength(5);
			expect(new Set(result).size).toBe(5);
			expect(result.every((n) => Number.isInteger(n) && n >= 0 && n < 10)).toBe(
				true
			);
		}
	});

	test.each([-42, 3.75, -12.9, NaN, Infinity, -Infinity])(
		"should normalize invalid or non-standard seed %s to valid integer indices",
		(seed) => {
			const result = generateIndices(seed, 5, 10);
			expect(result).toHaveLength(5);
			expect(new Set(result).size).toBe(5);
			expect(result.every((n) => Number.isInteger(n) && n >= 0 && n < 10)).toBe(
				true
			);
		}
	);

	test.each([
		[-1, 5],
		[2, -1],
		[1.5, 5],
		[2, 5.5],
		[NaN, 5],
		[2, NaN],
		[Infinity, 5],
		[2, Infinity],
	])(
		"should throw for negative or non-integer count=%s / limit=%s",
		(count, limit) => {
			expect(() => generateIndices(testSeed, count, limit)).toThrow(
				"Count and limit must be non-negative integers."
			);
		}
	);
});

describe(`${generateWeightedIndices.name}`, () => {
	test("returns deterministic results for the same seed and weights", () => {
		const weights = [10, 50, 1, 25, 100];
		const first = generateWeightedIndices(testSeed, 3, weights);
		const second = generateWeightedIndices(testSeed, 3, weights);

		expect(first).toEqual(second);
		expect(first).toHaveLength(3);
		expect(new Set(first).size).toBe(3);
		expect(first.every((n) => n >= 0 && n < weights.length)).toBe(true);
	});

	test("favors higher weights over lower weights across seeds", () => {
		const weights = [1, 100];
		let highWeightFirstCount = 0;

		for (let s = 1; s <= 100; s++) {
			const [picked] = generateWeightedIndices(s, 1, weights);
			if (picked === 1) {
				highWeightFirstCount++;
			}
		}

		expect(highWeightFirstCount).toBeGreaterThan(85);
	});

	test("clamps zero, negative, and NaN weights safely to positive floor", () => {
		const result = generateWeightedIndices(testSeed, 4, [0, -10, Number.NaN, 5]);
		expect(result).toHaveLength(4);
		expect(new Set(result).size).toBe(4);
		expect([...result].sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
	});

	test("handles count <= 0 and empty weights", () => {
		expect(generateWeightedIndices(testSeed, 0, [10, 20])).toEqual([]);
		expect(generateWeightedIndices(testSeed, -3, [10, 20])).toEqual([]);
		expect(generateWeightedIndices(testSeed, 3, [])).toEqual([]);
	});

	test("returns all unique indices when count >= weights.length", () => {
		const weights = [1, 2, 3, 4];
		const atLength = generateWeightedIndices(testSeed, 4, weights);
		const aboveLength = generateWeightedIndices(testSeed, 10, weights);

		expect(atLength).toHaveLength(4);
		expect([...atLength].sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
		expect(aboveLength).toHaveLength(4);
		expect([...aboveLength].sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
	});
});
