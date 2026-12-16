import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { Carousel } from "./Carousel";
import type { Item } from "../store";
import { createMockFile } from "../../test/factories";

function makeItem(overrides: Partial<Item> = {}): Item {
	return {
		file: createMockFile("notes/card.md"),
		score: 50,
		hint1: "Hint 1",
		hint2: "Hint 2",
		hint3: "Hint 3",
		...overrides,
	};
}

describe("Carousel", () => {
	it("filters undefined hints and starts at the first defined slide", () => {
		const item = makeItem({
			hint1: undefined,
			hint2: "Second Hint",
			hint3: "Third Hint",
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		const textInner = container.querySelector(".base-list-entry-text-inner");
		expect(textInner?.textContent).toBe("Second Hint");
	});

	it("starts at hint3 when hint1 and hint2 are undefined", () => {
		const item = makeItem({
			hint1: undefined,
			hint2: undefined,
			hint3: "Only Hint",
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("Only Hint");
	});

	it("advances forward and wraps backward around slides on chevron clicks", () => {
		const item = makeItem({
			hint1: "First",
			hint2: undefined,
			hint3: "Third",
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		const buttons = container.querySelectorAll(
			"button.base-list-entry-body-button",
		);
		expect(buttons).toHaveLength(2);
		const leftButton = buttons[0] as HTMLButtonElement;
		const rightButton = buttons[1] as HTMLButtonElement;

		const getSlideText = () =>
			container.querySelector(".base-list-entry-text-inner")?.textContent;

		expect(getSlideText()).toBe("First");

		// Left from index 0 wraps backward to last defined slide ("Third")
		fireEvent.click(leftButton);
		expect(getSlideText()).toBe("Third");

		// Right from last slide wraps forward to index 0 ("First")
		fireEvent.click(rightButton);
		expect(getSlideText()).toBe("First");

		// Right again advances to "Third"
		fireEvent.click(rightButton);
		expect(getSlideText()).toBe("Third");
	});

	it("renders an img when slide starts with app:// and text div otherwise", () => {
		const item = makeItem({
			hint1: "app://local/images/diagram.png",
			hint2: "Plain text slide",
			hint3: undefined,
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		const img = container.querySelector(
			"img.base-list-entry-image",
		) as HTMLImageElement | null;
		expect(img).not.toBeNull();
		expect(img?.getAttribute("alt")).toBe("Item Image");
		expect(img?.getAttribute("src")).toBe("app://local/images/diagram.png");
		expect(container.querySelector(".base-list-entry-text-inner")).toBeNull();

		const buttons = container.querySelectorAll(
			"button.base-list-entry-body-button",
		);
		fireEvent.click(buttons[1] as HTMLButtonElement);

		expect(container.querySelector("img.base-list-entry-image")).toBeNull();
		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("Plain text slide");
	});

	it("calls onClickItem with event and item.file.path when clicking .base-list-entry-text", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/target.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const textContainer = container.querySelector(
			".base-list-entry-text",
		) as HTMLElement;
		fireEvent.click(textContainer);

		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[0]).toBeInstanceOf(Event);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("folder/target.md");
	});

	it("handles zero slides safely when clicking chevron buttons", () => {
		const item = makeItem({
			hint1: undefined,
			hint2: undefined,
			hint3: undefined,
		});
		const { container, rerender } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		const prevButton = container.querySelector(
			'button[aria-label="Previous hint"]',
		) as HTMLButtonElement;
		const nextButton = container.querySelector(
			'button[aria-label="Next hint"]',
		) as HTMLButtonElement;

		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("");

		fireEvent.click(nextButton);
		fireEvent.click(prevButton);

		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("");

		// If slides later appear, index remains valid (not NaN)
		rerender(
			<Carousel
				item={makeItem({
					hint1: "Recovered Hint",
					hint2: undefined,
					hint3: undefined,
				})}
				onClickItem={vi.fn()}
			/>,
		);
		expect(
			container.querySelector(".base-list-entry-text-inner")?.textContent,
		).toBe("Recovered Hint");
	});

	it("clamps active slide index when slides shrink on rerender", () => {
		const threeSlideItem = makeItem({
			hint1: "Hint 1",
			hint2: "Hint 2",
			hint3: "Hint 3",
		});
		const { container, rerender } = render(
			<Carousel item={threeSlideItem} onClickItem={vi.fn()} />,
		);

		const nextButton = container.querySelector(
			'button[aria-label="Next hint"]',
		) as HTMLButtonElement;
		const getSlideText = () =>
			container.querySelector(".base-list-entry-text-inner")?.textContent;

		// Advance to index 2 ("Hint 3")
		fireEvent.click(nextButton);
		fireEvent.click(nextButton);
		expect(getSlideText()).toBe("Hint 3");

		// Shrink to 2 slides: index 2 wraps via 2 % 2 = 0 ("Hint 1") instead of out-of-bounds undefined
		const twoSlideItem = makeItem({
			hint1: "Hint 1",
			hint2: "Hint 2",
			hint3: undefined,
		});
		rerender(<Carousel item={twoSlideItem} onClickItem={vi.fn()} />);

		expect(getSlideText()).toBe("Hint 1");

		fireEvent.click(nextButton);
		expect(getSlideText()).toBe("Hint 2");
	});

	it('renders chevron buttons with type="button" and descriptive aria-labels', () => {
		const { container } = render(
			<Carousel item={makeItem()} onClickItem={vi.fn()} />,
		);

		const buttons = container.querySelectorAll(
			"button.base-list-entry-body-button",
		);
		expect(buttons).toHaveLength(2);
		expect(buttons[0]?.getAttribute("type")).toBe("button");
		expect(buttons[0]?.getAttribute("aria-label")).toBe("Previous hint");
		expect(buttons[1]?.getAttribute("type")).toBe("button");
		expect(buttons[1]?.getAttribute("aria-label")).toBe("Next hint");
	});

	it("activates .base-list-entry-text via Enter and Space keys", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/keyboard.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const textContainer = container.querySelector(
			".base-list-entry-text",
		) as HTMLElement;
		expect(textContainer.getAttribute("role")).toBe("button");
		expect(textContainer.getAttribute("tabindex")).toBe("0");

		fireEvent.keyDown(textContainer, { key: "Enter" });
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("folder/keyboard.md");

		const spaceEvent = new KeyboardEvent("keydown", {
			key: " ",
			bubbles: true,
			cancelable: true,
		});
		textContainer.dispatchEvent(spaceEvent);
		expect(spaceEvent.defaultPrevented).toBe(true);
		expect(onClickItem).toHaveBeenCalledTimes(2);
		expect(onClickItem.mock.calls[1]?.[1]).toBe("folder/keyboard.md");

		fireEvent.keyDown(textContainer, { key: "Escape" });
		expect(onClickItem).toHaveBeenCalledTimes(2);
	});
});
