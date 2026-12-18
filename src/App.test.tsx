import { fireEvent, render, waitFor } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { ObfuscatedViewApp, RandomViewApp, StaticViewApp } from "./App";
import { createItemsSignal, Item, ObfuscatedItem, Slide } from "./store";
import { createMockFile } from "../test/factories";

const textSlide = (text: string, label = "Hint"): Slide => ({
	label,
	content: { kind: "text", text },
});

describe("RandomViewApp", () => {
	it("renders Header with Shuffle button, cards from itemsSignal, reacts to updates, and wires callbacks", async () => {
		const randomItemsSignal = createItemsSignal<Item>();
		const file1 = createMockFile("notes/one.md");
		const file2 = createMockFile("notes/two.md");
		randomItemsSignal.value = [
			{
				file: file1,
				score: 40,
				slides: [textSlide("Hint One")],
			},
		];

		const onShuffle = vi.fn();
		const onClickItem = vi.fn();
		const onChangeScore = vi.fn(async () => {});

		const { container, getByText } = render(
			<RandomViewApp
				itemsSignal={randomItemsSignal}
				onShuffle={onShuffle}
				onClickItem={onClickItem}
				onChangeScore={onChangeScore}
			/>,
		);

		expect(container.querySelector(".sinitsa-header")).not.toBeNull();
		const shuffleButton = getByText("Shuffle").closest(
			"button",
		) as HTMLButtonElement;
		expect(shuffleButton).not.toBeNull();
		fireEvent.click(shuffleButton);
		expect(onShuffle).toHaveBeenCalledTimes(1);

		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(1);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Hint One");
		expect(
			container.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("40");

		// Reacts to signal update
		randomItemsSignal.value = [
			{
				file: file1,
				score: 40,
				slides: [textSlide("Hint One")],
			},
			{
				file: file2,
				score: 75,
				slides: [textSlide("Hint Two")],
			},
		];

		await waitFor(() => {
			expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(2);
		});

		const cards = container.querySelectorAll(".sinitsa-card");
		const secondCard = cards[1] as HTMLElement;

		// Wires onClickItem
		fireEvent.click(
			secondCard.querySelector(".sinitsa-slide") as HTMLElement,
		);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("notes/two.md");

		// Wires onChangeScore (index=1, file=file2, delta=+1 via third score button)
		const scoreButtons = secondCard.querySelectorAll(
			"button.sinitsa-score-button",
		);
		expect(scoreButtons).toHaveLength(4);
		fireEvent.click(scoreButtons[2] as HTMLButtonElement);
		expect(onChangeScore).toHaveBeenCalledWith(1, file2, 1);
	});
});

describe("StaticViewApp", () => {
	it("renders Header without Shuffle button and cards from itemsSignal", () => {
		const staticItemsSignal = createItemsSignal<Item>();
		const file1 = createMockFile("static/a.md");
		const file2 = createMockFile("static/b.md");
		staticItemsSignal.value = [
			{
				file: file1,
				score: 10,
				slides: [textSlide("Static A")],
			},
			{
				file: file2,
				score: 90,
				slides: [textSlide("Static B")],
			},
		];

		const onClickItem = vi.fn();
		const onChangeScore = vi.fn(async () => {});

		const { container, queryByText } = render(
			<StaticViewApp
				itemsSignal={staticItemsSignal}
				onClickItem={onClickItem}
				onChangeScore={onChangeScore}
			/>,
		);

		const header = container.querySelector(".sinitsa-header");
		expect(header).not.toBeNull();
		expect(queryByText("Shuffle")).toBeNull();
		expect(header?.querySelector("button")).toBeNull();

		const cards = container.querySelectorAll(".sinitsa-card");
		expect(cards).toHaveLength(2);
		expect(
			cards[0]?.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Static A");
		expect(
			cards[1]?.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Static B");

		fireEvent.click(
			cards[0]?.querySelector(".sinitsa-slide") as HTMLElement,
		);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("static/a.md");

		const firstCardScoreButtons = cards[0]?.querySelectorAll(
			"button.sinitsa-score-button",
		);
		fireEvent.click(firstCardScoreButtons?.[0] as HTMLButtonElement);
		expect(onChangeScore).toHaveBeenCalledWith(0, file1, -5);
	});
});

describe("ObfuscatedViewApp", () => {
	it("renders Header with Shuffle button and ObfuscatedReading + ScoreControl cards from itemsSignal", () => {
		const obfuscatedItemsSignal = createItemsSignal<ObfuscatedItem>();
		const file1 = createMockFile("partial/one.md");
		const file2 = createMockFile("partial/two.md");
		obfuscatedItemsSignal.value = [
			{
				file: file1,
				score: 55,
				readings: "a,b,c",
				answer: "XYZ",
				index: 1,
			},
			{
				file: file2,
				score: 80,
				readings: "p,q",
				answer: "MN",
				index: 0,
			},
		];

		const onShuffle = vi.fn();
		const onClickItem = vi.fn();
		const onChangeScore = vi.fn(async () => {});

		const { container, getByText } = render(
			<ObfuscatedViewApp
				itemsSignal={obfuscatedItemsSignal}
				onShuffle={onShuffle}
				onClickItem={onClickItem}
				onChangeScore={onChangeScore}
			/>,
		);

		const shuffleButton = getByText("Shuffle").closest(
			"button",
		) as HTMLButtonElement;
		expect(shuffleButton).not.toBeNull();
		fireEvent.click(shuffleButton);
		expect(onShuffle).toHaveBeenCalledTimes(1);

		const cards = container.querySelectorAll(".sinitsa-card");
		expect(cards).toHaveLength(2);

		expect(
			cards[0]?.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("aYc");
		expect(
			cards[0]?.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("55");

		expect(
			cards[1]?.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Mq");
		expect(
			cards[1]?.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("80");

		fireEvent.click(
			cards[1]?.querySelector(".sinitsa-slide") as HTMLElement,
		);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("partial/two.md");

		const secondCardScoreButtons = cards[1]?.querySelectorAll(
			"button.sinitsa-score-button",
		);
		fireEvent.click(secondCardScoreButtons?.[3] as HTMLButtonElement);
		expect(onChangeScore).toHaveBeenCalledWith(1, file2, 5);
	});
});
