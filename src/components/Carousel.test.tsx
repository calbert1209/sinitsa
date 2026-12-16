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
});
