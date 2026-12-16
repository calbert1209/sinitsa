import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { ObfuscatedReading } from "./ObfuscatedReading";
import type { ObfuscatedItem } from "../store";
import { createMockFile } from "../../test/factories";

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
	it("replaces the segment at item.index with answer[index] and joins without commas", () => {
		const item = makeObfuscatedItem({
			readings: "r0,r1,r2",
			answer: "XYZ",
			index: 1,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("r0Yr2");
	});

	it("renders empty string when item.readings is undefined", () => {
		const item = makeObfuscatedItem({
			readings: undefined,
			answer: "ABC",
			index: 0,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("");
	});

	it("handles missing or short item.answer by substituting empty string", () => {
		const missingAnswerItem = makeObfuscatedItem({
			readings: "a,b,c",
			answer: undefined,
			index: 1,
		});
		const { container: c1 } = render(
			<ObfuscatedReading item={missingAnswerItem} onClickItem={vi.fn()} />,
		);
		expect(c1.querySelector(".base-list-entry-text-inner")?.textContent).toBe(
			"ac",
		);

		const shortAnswerItem = makeObfuscatedItem({
			readings: "a,b,c",
			answer: "Z",
			index: 2,
		});
		const { container: c2 } = render(
			<ObfuscatedReading item={shortAnswerItem} onClickItem={vi.fn()} />,
		);
		expect(c2.querySelector(".base-list-entry-text-inner")?.textContent).toBe(
			"ab",
		);
	});

	it("toggles between reading slide and full answer slide on left and right chevron clicks", () => {
		const item = makeObfuscatedItem({
			readings: "h0,h1,h2",
			answer: "CAT",
			index: 0,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		const buttons = container.querySelectorAll(
			"button.base-list-entry-body-button",
		);
		expect(buttons).toHaveLength(2);
		const leftButton = buttons[0] as HTMLButtonElement;
		const rightButton = buttons[1] as HTMLButtonElement;

		const getSlideText = () =>
			container.querySelector(".base-list-entry-text-inner")?.textContent;

		expect(getSlideText()).toBe("Ch1h2");

		fireEvent.click(rightButton);
		expect(getSlideText()).toBe("CAT");

		fireEvent.click(rightButton);
		expect(getSlideText()).toBe("Ch1h2");

		fireEvent.click(leftButton);
		expect(getSlideText()).toBe("CAT");

		fireEvent.click(leftButton);
		expect(getSlideText()).toBe("Ch1h2");
	});

	it("renders an img when the active slide starts with app:// and preserves commas in app:// reading URLs", () => {
		const item = makeObfuscatedItem({
			readings: "app://local/a,b,c.png",
			answer: "XY",
			index: 1,
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={vi.fn()} />,
		);

		const readingImg = container.querySelector(
			"img.base-list-entry-image",
		) as HTMLImageElement | null;
		expect(readingImg).not.toBeNull();
		expect(readingImg?.getAttribute("alt")).toBe("Item Image");
		expect(readingImg?.getAttribute("src")).toBe("app://local/a,b,c.png");

		// Switch to answer slide which is plain text
		const rightButton = container.querySelectorAll(
			"button.base-list-entry-body-button",
		)[1] as HTMLButtonElement;
		fireEvent.click(rightButton);

		expect(container.querySelector("img.base-list-entry-image")).toBeNull();
		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("XY");

		// Also verify answer slide starting with app:// renders <img>
		const answerImageItem = makeObfuscatedItem({
			readings: "r0,r1",
			answer: "app://local/answer.png",
			index: 0,
		});
		const { container: c2 } = render(
			<ObfuscatedReading item={answerImageItem} onClickItem={vi.fn()} />,
		);
		fireEvent.click(
			c2.querySelectorAll(
				"button.base-list-entry-body-button",
			)[1] as HTMLButtonElement,
		);
		const answerImg = c2.querySelector(
			"img.base-list-entry-image",
		) as HTMLImageElement | null;
		expect(answerImg).not.toBeNull();
		expect(answerImg?.getAttribute("src")).toBe("app://local/answer.png");
	});

	it("calls onClickItem with event and item.file.path when clicking .base-list-entry-text", () => {
		const onClickItem = vi.fn();
		const item = makeObfuscatedItem({
			file: createMockFile("vocab/clicked.md"),
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={onClickItem} />,
		);

		const textContainer = container.querySelector(
			".base-list-entry-text",
		) as HTMLElement;
		fireEvent.click(textContainer);

		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[0]).toBeInstanceOf(Event);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("vocab/clicked.md");
	});

	it("recomputes readingSlide when rerendered with only item.answer changed", () => {
		const onClickItem = vi.fn();
		const initialItem = makeObfuscatedItem({
			readings: "r0,r1,r2",
			answer: "ABC",
			index: 1,
		});
		const { container, rerender } = render(
			<ObfuscatedReading item={initialItem} onClickItem={onClickItem} />,
		);

		const getSlideText = () =>
			container.querySelector(".base-list-entry-text-inner")?.textContent;

		expect(getSlideText()).toBe("r0Br2");

		const updatedItem = makeObfuscatedItem({
			readings: "r0,r1,r2",
			answer: "XYZ",
			index: 1,
		});
		rerender(<ObfuscatedReading item={updatedItem} onClickItem={onClickItem} />);

		// readingSlide recomputes with the new answer ("r0Yr2")
		expect(getSlideText()).toBe("r0Yr2");

		// answerSlide updates to "XYZ"
		const rightButton = container.querySelectorAll(
			"button.base-list-entry-body-button",
		)[1] as HTMLButtonElement;
		fireEvent.click(rightButton);
		expect(getSlideText()).toBe("XYZ");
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

		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("r0--D");
	});

	it('renders chevron buttons with type="button" and descriptive aria-labels', () => {
		const { container } = render(
			<ObfuscatedReading item={makeObfuscatedItem()} onClickItem={vi.fn()} />,
		);

		const buttons = container.querySelectorAll(
			"button.base-list-entry-body-button",
		);
		expect(buttons).toHaveLength(2);
		expect(buttons[0]?.getAttribute("type")).toBe("button");
		expect(buttons[0]?.getAttribute("aria-label")).toBe("Previous slide");
		expect(buttons[1]?.getAttribute("type")).toBe("button");
		expect(buttons[1]?.getAttribute("aria-label")).toBe("Next slide");
	});

	it("activates .base-list-entry-text via Enter and Space keys", () => {
		const onClickItem = vi.fn();
		const item = makeObfuscatedItem({
			file: createMockFile("vocab/keyboard.md"),
		});
		const { container } = render(
			<ObfuscatedReading item={item} onClickItem={onClickItem} />,
		);

		const textContainer = container.querySelector(
			".base-list-entry-text",
		) as HTMLElement;
		expect(textContainer.getAttribute("role")).toBe("button");
		expect(textContainer.getAttribute("tabindex")).toBe("0");

		fireEvent.keyDown(textContainer, { key: "Enter" });
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("vocab/keyboard.md");

		const spaceEvent = new KeyboardEvent("keydown", {
			key: " ",
			bubbles: true,
			cancelable: true,
		});
		textContainer.dispatchEvent(spaceEvent);
		expect(spaceEvent.defaultPrevented).toBe(true);
		expect(onClickItem).toHaveBeenCalledTimes(2);
		expect(onClickItem.mock.calls[1]?.[1]).toBe("vocab/keyboard.md");

		fireEvent.keyDown(textContainer, { key: "Escape" });
		expect(onClickItem).toHaveBeenCalledTimes(2);
	});
});
