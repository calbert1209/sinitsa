import { fireEvent, render, waitFor } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { ObfuscatedViewApp, RandomViewApp, StaticViewApp } from "./App";
import {
	createItemsSignal,
	createViewMetaSignal,
	Item,
	ObfuscatedItem,
	Slide,
} from "./store";
import { createMockFile } from "../test/factories";

const textSlide = (text: string, label = "Hint"): Slide => ({
	label,
	content: { kind: "text", text },
});

describe("RandomViewApp", () => {
	it("renders Header with sample context and Shuffle button, cards from itemsSignal, reacts to updates, and wires callbacks", async () => {
		const randomItemsSignal = createItemsSignal<Item>();
		const metaSignal = createViewMetaSignal();
		const file1 = createMockFile("notes/one.md");
		const file2 = createMockFile("notes/two.md");
		randomItemsSignal.value = [
			{
				file: file1,
				score: 40,
				slides: [textSlide("Hint One")],
			},
		];
		metaSignal.value = { total: 5, seed: 100 };

		const onShuffle = vi.fn();
		const onClickItem = vi.fn();
		const onChangeScore = vi.fn(async () => {});

		const { container, getByText } = render(
			<RandomViewApp
				itemsSignal={randomItemsSignal}
				metaSignal={metaSignal}
				onShuffle={onShuffle}
				onClickItem={onClickItem}
				onChangeScore={onChangeScore}
			/>,
		);

		expect(container.querySelector(".sinitsa-header")).not.toBeNull();
		expect(
			container.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 1 of 5");
		const shuffleButton = getByText("Shuffle").closest(
			"button",
		) as HTMLButtonElement;
		expect(shuffleButton).not.toBeNull();
		expect(shuffleButton.disabled).toBe(false);
		fireEvent.click(shuffleButton);
		expect(onShuffle).toHaveBeenCalledTimes(1);

		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(1);
		expect(
			container.querySelector(".sinitsa-card")?.classList.contains("sinitsa-card-fade"),
		).toBe(true);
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

		// Wires onClickItem via open-note button
		fireEvent.click(
			secondCard.querySelector(".sinitsa-open-note-button") as HTMLElement,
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

	it("renders empty state when total is 0", () => {
		const itemsSignal = createItemsSignal<Item>();
		const metaSignal = createViewMetaSignal();

		const { container } = render(
			<RandomViewApp
				itemsSignal={itemsSignal}
				metaSignal={metaSignal}
				onShuffle={vi.fn()}
				onClickItem={vi.fn()}
				onChangeScore={vi.fn(async () => {})}
			/>,
		);

		expect(container.querySelectorAll(".sinitsa-card")).toHaveLength(0);
		expect(container.querySelector(".sinitsa-empty-state")?.textContent).toBe(
			"No items match this base's filters.",
		);
		const shuffleButton = container.querySelector(
			"button.sinitsa-shuffle-button",
		) as HTMLButtonElement;
		expect(shuffleButton.disabled).toBe(true);
		expect(shuffleButton.getAttribute("title")).toBe("No items to shuffle");
	});

	it("resets card slide state when seed changes in metaSignal", async () => {
		const itemsSignal = createItemsSignal<Item>();
		const metaSignal = createViewMetaSignal();
		const file1 = createMockFile("notes/one.md");
		itemsSignal.value = [
			{
				file: file1,
				score: 40,
				slides: [textSlide("Slide A"), textSlide("Slide B")],
			},
		];
		metaSignal.value = { total: 3, seed: 100 };

		const { container } = render(
			<RandomViewApp
				itemsSignal={itemsSignal}
				metaSignal={metaSignal}
				onShuffle={vi.fn()}
				onClickItem={vi.fn()}
				onChangeScore={vi.fn(async () => {})}
			/>,
		);

		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Slide A");

		const navButtons = container.querySelectorAll(".sinitsa-nav-button");
		fireEvent.click(navButtons[1] as HTMLButtonElement);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Slide B");

		// Simulate shuffle changing seed with the same file still in the sample
		metaSignal.value = { total: 3, seed: 200 };

		await waitFor(() => {
			expect(
				container.querySelector(".sinitsa-slide-text")?.textContent,
			).toBe("Slide A");
		});
	});
});

describe("StaticViewApp", () => {
	it("hides Header and renders cards from itemsSignal", () => {
		const staticItemsSignal = createItemsSignal<Item>();
		const metaSignal = createViewMetaSignal();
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
		metaSignal.value = { total: 2, seed: 0 };

		const onClickItem = vi.fn();
		const onChangeScore = vi.fn(async () => {});

		const { container, queryByText } = render(
			<StaticViewApp
				itemsSignal={staticItemsSignal}
				metaSignal={metaSignal}
				onClickItem={onClickItem}
				onChangeScore={onChangeScore}
			/>,
		);

		expect(container.querySelector(".sinitsa-header")).toBeNull();
		expect(queryByText("Shuffle")).toBeNull();

		const cards = container.querySelectorAll(".sinitsa-card");
		expect(cards).toHaveLength(2);
		expect(
			cards[0]?.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Static A");
		expect(
			cards[1]?.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Static B");

		fireEvent.click(
			cards[0]?.querySelector(".sinitsa-open-note-button") as HTMLElement,
		);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("static/a.md");

		const firstCardScoreButtons = cards[0]?.querySelectorAll(
			"button.sinitsa-score-button",
		);
		fireEvent.click(firstCardScoreButtons?.[0] as HTMLButtonElement);
		expect(onChangeScore).toHaveBeenCalledWith(0, file1, -5);
	});

	it("renders empty state when total is 0", () => {
		const staticItemsSignal = createItemsSignal<Item>();
		const metaSignal = createViewMetaSignal();

		const { container } = render(
			<StaticViewApp
				itemsSignal={staticItemsSignal}
				metaSignal={metaSignal}
				onClickItem={vi.fn()}
				onChangeScore={vi.fn(async () => {})}
			/>,
		);

		expect(container.querySelector(".sinitsa-header")).toBeNull();
		expect(container.querySelector(".sinitsa-empty-state")?.textContent).toBe(
			"No items match this base's filters.",
		);
	});
});

describe("ObfuscatedViewApp", () => {
	it("renders Header with Shuffle button and ObfuscatedReading + ScoreControl cards from itemsSignal", () => {
		const obfuscatedItemsSignal = createItemsSignal<ObfuscatedItem>();
		const metaSignal = createViewMetaSignal();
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
		metaSignal.value = { total: 4, seed: 42 };

		const onShuffle = vi.fn();
		const onClickItem = vi.fn();
		const onChangeScore = vi.fn(async () => {});

		const { container, getByText } = render(
			<ObfuscatedViewApp
				itemsSignal={obfuscatedItemsSignal}
				metaSignal={metaSignal}
				onShuffle={onShuffle}
				onClickItem={onClickItem}
				onChangeScore={onChangeScore}
			/>,
		);

		expect(
			container.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 2 of 4");
		const shuffleButton = getByText("Shuffle").closest(
			"button",
		) as HTMLButtonElement;
		expect(shuffleButton).not.toBeNull();
		expect(shuffleButton.disabled).toBe(false);
		fireEvent.click(shuffleButton);
		expect(onShuffle).toHaveBeenCalledTimes(1);

		const cards = container.querySelectorAll(".sinitsa-card");
		expect(cards).toHaveLength(2);

		expect(
			cards[0]?.querySelector(".sinitsa-reading-chips")?.textContent,
		).toBe("aYc");
		expect(
			cards[0]?.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("55");

		expect(
			cards[1]?.querySelector(".sinitsa-reading-chips")?.textContent,
		).toBe("Mq");
		expect(
			cards[1]?.querySelector(".sinitsa-score-value")?.textContent,
		).toBe("80");

		fireEvent.click(
			cards[1]?.querySelector('[aria-label="Open note"]') as HTMLElement,
		);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("partial/two.md");

		const secondCardScoreButtons = cards[1]?.querySelectorAll(
			"button.sinitsa-score-button",
		);
		fireEvent.click(secondCardScoreButtons?.[3] as HTMLButtonElement);
		expect(onChangeScore).toHaveBeenCalledWith(1, file2, 5);
	});

	it("applies is-compact by default, is-large when cardSize='large', and passes scoreConfig to ScoreControl", () => {
		const itemsSignal = createItemsSignal<Item>();
		const metaSignal = createViewMetaSignal();
		const file1 = createMockFile("notes/custom.md");
		itemsSignal.value = [
			{
				file: file1,
				score: 0,
				slides: [textSlide("Custom")],
			},
		];
		metaSignal.value = { total: 1, seed: 1 };

		const onChangeScore = vi.fn(async () => {});
		const { container, rerender } = render(
			<RandomViewApp
				itemsSignal={itemsSignal}
				metaSignal={metaSignal}
				onShuffle={vi.fn()}
				onClickItem={vi.fn()}
				onChangeScore={onChangeScore}
			/>,
		);

		expect(
			container.querySelector(".sinitsa-card")?.classList.contains("is-compact"),
		).toBe(true);

		rerender(
			<RandomViewApp
				itemsSignal={itemsSignal}
				metaSignal={metaSignal}
				onShuffle={vi.fn()}
				onClickItem={vi.fn()}
				onChangeScore={onChangeScore}
				cardSize="large"
				scoreConfig={{ min: -10, max: 10, smallStep: 2, largeStep: 4 }}
			/>,
		);

		const card = container.querySelector(".sinitsa-card");
		expect(card?.classList.contains("is-large")).toBe(true);
		expect(card?.classList.contains("is-compact")).toBe(false);

		const buttons = container.querySelectorAll("button.sinitsa-score-button");
		expect(Array.from(buttons).map((b) => b.textContent)).toEqual([
			"−4",
			"−2",
			"+2",
			"+4",
		]);
		fireEvent.click(buttons[2] as HTMLButtonElement);
		expect(onChangeScore).toHaveBeenCalledWith(0, file1, 2);

		const fill = container.querySelector(
			".sinitsa-score-bar-fill",
		) as HTMLElement;
		expect(fill.style.width).toBe("50%");
	});
});
