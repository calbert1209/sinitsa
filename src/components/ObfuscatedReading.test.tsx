import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { createMockFile } from "../../test/factories";
import { SinitsaEvent } from "../events";
import type { ObfuscatedItem } from "../store";
import { ObfuscatedReading } from "./ObfuscatedReading";

function makeObfuscatedItem(
	overrides: Partial<ObfuscatedItem> = {},
): ObfuscatedItem {
	return {
		file: createMockFile("vocab/item.md"),
		score: 50,
		readings: "か,き,く",
		answer: "ABC",
		index: 1,
		...overrides,
	};
}

describe("ObfuscatedReading", () => {
	it("renders each reading segment as a chip and marks item.index with .is-revealed", () => {
		const item = makeObfuscatedItem({
			readings: "r0,r1,r2",
			answer: "XYZ",
			index: 1,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		expect(
			container.querySelector("[data-sinitsa-slides]"),
		).not.toBeNull();

		const chips = Array.from(
			container.querySelectorAll(".sinitsa-reading-chip"),
		);
		expect(chips.map((c) => c.textContent)).toEqual(["r0", "Y", "r2"]);
		expect(chips[0]?.classList.contains("is-revealed")).toBe(false);
		expect(chips[1]?.classList.contains("is-revealed")).toBe(true);
		expect(chips[2]?.classList.contains("is-revealed")).toBe(false);
	});

	it("renders an empty-state message when item.readings is undefined or empty", () => {
		const { container: c1 } = render(
			<ObfuscatedReading
				item={makeObfuscatedItem({ readings: undefined })}
				onClickItem={vi.fn()}
			/>,
		);
		expect(c1.querySelectorAll(".sinitsa-reading-chip")).toHaveLength(0);
		expect(c1.querySelector(".sinitsa-reading-empty")?.textContent).toBe(
			"No reading available",
		);

		const { container: c2 } = render(
			<ObfuscatedReading
				item={makeObfuscatedItem({ readings: "" })}
				onClickItem={vi.fn()}
			/>,
		);
		expect(c2.querySelectorAll(".sinitsa-reading-chip")).toHaveLength(0);
		expect(c2.querySelector(".sinitsa-reading-empty")?.textContent).toBe(
			"No reading available",
		);
	});

	it("handles missing or short item.answer by substituting empty string in the revealed chip", () => {
		const missingAnswerItem = makeObfuscatedItem({
			readings: "a,b,c",
			answer: undefined,
			index: 1,
		});
		const { container: c1 } = render(
			<ObfuscatedReading item={missingAnswerItem} onClickItem={vi.fn()} />,
		);
		const chips1 = Array.from(
			c1.querySelectorAll(".sinitsa-reading-chip"),
		);
		expect(chips1.map((c) => c.textContent)).toEqual(["a", "", "c"]);
		expect(chips1[1]?.classList.contains("is-revealed")).toBe(true);

		const shortAnswerItem = makeObfuscatedItem({
			readings: "a,b,c",
			answer: "Z",
			index: 2,
		});
		const { container: c2 } = render(
			<ObfuscatedReading item={shortAnswerItem} onClickItem={vi.fn()} />,
		);
		const chips2 = Array.from(
			c2.querySelectorAll(".sinitsa-reading-chip"),
		);
		expect(chips2.map((c) => c.textContent)).toEqual(["a", "b", ""]);
		expect(chips2[2]?.classList.contains("is-revealed")).toBe(true);
	});

	it("pads short readings with '-' up to item.index without sparse holes", () => {
		const item = makeObfuscatedItem({
			readings: "r0",
			answer: "ABCD",
			index: 3,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		const chips = Array.from(
			container.querySelectorAll(".sinitsa-reading-chip"),
		);
		expect(chips.map((c) => c.textContent)).toEqual(["r0", "-", "-", "D"]);
		expect(chips[3]?.classList.contains("is-revealed")).toBe(true);
	});

	it("toggles between reading chips and full answer via the Show/Hide answer button", () => {
		const item = makeObfuscatedItem({
			readings: "h0,h1,h2",
			answer: "CAT",
			index: 0,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		const toggleButton = container.querySelector(
			"button.sinitsa-reveal-button",
		) as HTMLButtonElement;
		expect(toggleButton).not.toBeNull();
		expect(toggleButton.getAttribute("type")).toBe("button");
		expect(toggleButton.getAttribute("aria-pressed")).toBe("false");
		expect(toggleButton.textContent).toBe("Show answer");
		expect(toggleButton.querySelector("svg.lucide-eye")).not.toBeNull();

		expect(
			Array.from(container.querySelectorAll(".sinitsa-reading-chip")).map(
				(c) => c.textContent,
			),
		).toEqual(["C", "h1", "h2"]);

		fireEvent.click(toggleButton);

		expect(toggleButton.getAttribute("aria-pressed")).toBe("true");
		expect(toggleButton.textContent).toBe("Hide answer");
		expect(toggleButton.querySelector("svg.lucide-eye-off")).not.toBeNull();
		expect(container.querySelectorAll(".sinitsa-reading-chip")).toHaveLength(
			0,
		);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("CAT");

		fireEvent.click(toggleButton);

		expect(toggleButton.getAttribute("aria-pressed")).toBe("false");
		expect(toggleButton.textContent).toBe("Show answer");
		expect(
			Array.from(container.querySelectorAll(".sinitsa-reading-chip")).map(
				(c) => c.textContent,
			),
		).toEqual(["C", "h1", "h2"]);
	});

	it("renders an img when reading or answer starts with app:// and preserves commas in app:// URLs", () => {
		const item = makeObfuscatedItem({
			readings: "app://local/a,b,c.png",
			answer: "XY",
			index: 1,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		const readingImg = container.querySelector(
			"img.sinitsa-slide-image",
		) as HTMLImageElement | null;
		expect(readingImg).not.toBeNull();
		expect(readingImg?.getAttribute("alt")).toBe("Item Image");
		expect(readingImg?.getAttribute("src")).toBe("app://local/a,b,c.png");

		const toggleButton = container.querySelector(
			"button.sinitsa-reveal-button",
		) as HTMLButtonElement;
		fireEvent.click(toggleButton);

		expect(container.querySelector("img.sinitsa-slide-image")).toBeNull();
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("XY");

		const answerImageItem = makeObfuscatedItem({
			readings: "r0,r1",
			answer: "app://local/answer.png",
			index: 0,
		});
		const { container: c2 } = render(
			<ObfuscatedReading item={answerImageItem} onClickItem={vi.fn()} />,
		);
		fireEvent.click(
			c2.querySelector("button.sinitsa-reveal-button") as HTMLButtonElement,
		);
		const answerImg = c2.querySelector(
			"img.sinitsa-slide-image",
		) as HTMLImageElement | null;
		expect(answerImg).not.toBeNull();
		expect(answerImg?.getAttribute("src")).toBe("app://local/answer.png");
	});

	it("toggles answer on body click and calls onClickItem on mod-click", () => {
		const onClickItem = vi.fn();
		const item = makeObfuscatedItem({
			file: createMockFile("vocab/clicked.md"),
			readings: "r0,r1",
			answer: "AB",
			index: 0,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={onClickItem} />,
		);

		const slideBody = container.querySelector(
			".sinitsa-slide",
		) as HTMLElement;

		fireEvent.click(slideBody);
		expect(onClickItem).not.toHaveBeenCalled();
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("AB");

		fireEvent.click(slideBody, { metaKey: true });
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[0]).toBeInstanceOf(Event);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("vocab/clicked.md");
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("AB");
	});

	it("renders an open-note button that calls onClickItem", () => {
		const onClickItem = vi.fn();
		const item = makeObfuscatedItem({
			file: createMockFile("vocab/open-me.md"),
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={onClickItem} />,
		);

		const openButton = container.querySelector(
			'button[aria-label="Open note"]',
		) as HTMLButtonElement;
		expect(openButton).not.toBeNull();
		expect(openButton.getAttribute("type")).toBe("button");
		expect(openButton.getAttribute("title")).toBe("Open note");

		fireEvent.click(openButton);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[0]).toBeInstanceOf(Event);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("vocab/open-me.md");
	});

	it("toggles answer on Enter, Space (with preventDefault), ArrowLeft, and ArrowRight", () => {
		const onClickItem = vi.fn();
		const item = makeObfuscatedItem({
			readings: "r0,r1",
			answer: "AB",
			index: 0,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={onClickItem} />,
		);

		const slideBody = container.querySelector(
			".sinitsa-slide",
		) as HTMLElement;
		expect(slideBody.getAttribute("role")).toBe("button");
		expect(slideBody.getAttribute("tabindex")).toBe("0");

		const isRevealed = () =>
			container
				.querySelector("button.sinitsa-reveal-button")
				?.getAttribute("aria-pressed") === "true";

		expect(isRevealed()).toBe(false);

		fireEvent.keyDown(slideBody, { key: "Enter" });
		expect(isRevealed()).toBe(true);

		const spaceEvent = new KeyboardEvent("keydown", {
			key: " ",
			bubbles: true,
			cancelable: true,
		});
		fireEvent(slideBody, spaceEvent);
		expect(spaceEvent.defaultPrevented).toBe(true);
		expect(isRevealed()).toBe(false);

		fireEvent.keyDown(slideBody, { key: "ArrowRight" });
		expect(isRevealed()).toBe(true);

		fireEvent.keyDown(slideBody, { key: "ArrowLeft" });
		expect(isRevealed()).toBe(false);

		fireEvent.keyDown(slideBody, { key: "Escape" });
		expect(isRevealed()).toBe(false);
		expect(onClickItem).not.toHaveBeenCalled();
	});

	it("toggles answer when SinitsaEvent.toggleAnswer is dispatched on [data-sinitsa-slides]", () => {
		const item = makeObfuscatedItem({
			readings: "r0,r1",
			answer: "AB",
			index: 0,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		const root = container.querySelector(
			"[data-sinitsa-slides]",
		) as HTMLElement;
		expect(root).not.toBeNull();

		const isRevealed = () =>
			container
				.querySelector("button.sinitsa-reveal-button")
				?.getAttribute("aria-pressed") === "true";

		expect(isRevealed()).toBe(false);

		fireEvent(
			root,
			new CustomEvent(SinitsaEvent.toggleAnswer, { bubbles: true }),
		);
		expect(isRevealed()).toBe(true);

		fireEvent(
			root,
			new CustomEvent(SinitsaEvent.toggleAnswer, { bubbles: true }),
		);
		expect(isRevealed()).toBe(false);
	});

	it("recomputes reading chips and answer when rerendered with updated item.answer", () => {
		const onClickItem = vi.fn();
		const initialItem = makeObfuscatedItem({
			readings: "r0,r1,r2",
			answer: "ABC",
			index: 1,
		});
		const { container, rerender } = render(
			<ObfuscatedReading item={initialItem} onClickItem={onClickItem} />,
		);

		expect(
			Array.from(container.querySelectorAll(".sinitsa-reading-chip")).map(
				(c) => c.textContent,
			),
		).toEqual(["r0", "B", "r2"]);

		const updatedItem = makeObfuscatedItem({
			readings: "r0,r1,r2",
			answer: "XYZ",
			index: 1,
		});
		rerender(
			<ObfuscatedReading item={updatedItem} onClickItem={onClickItem} />,
		);

		expect(
			Array.from(container.querySelectorAll(".sinitsa-reading-chip")).map(
				(c) => c.textContent,
			),
		).toEqual(["r0", "Y", "r2"]);

		const toggleButton = container.querySelector(
			"button.sinitsa-reveal-button",
		) as HTMLButtonElement;
		fireEvent.click(toggleButton);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("XYZ");
	});
});
