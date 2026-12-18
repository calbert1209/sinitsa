import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { Carousel } from "./Carousel";
import type { Item, Slide } from "../store";
import { createMockFile } from "../../test/factories";

const textSlide = (text: string, label = "Hint"): Slide => ({
	label,
	content: { kind: "text", text },
});

function makeItem(overrides: Partial<Item> = {}): Item {
	return {
		file: createMockFile("notes/card.md"),
		score: 50,
		slides: [textSlide("Hint 1"), textSlide("Hint 2"), textSlide("Hint 3")],
		...overrides,
	};
}

describe("Carousel", () => {
	it("starts at the first defined slide and exposes data-sinitsa-slides", () => {
		const item = makeItem({
			slides: [textSlide("Second Hint"), textSlide("Third Hint")],
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		expect(
			container.querySelector("[data-sinitsa-slides]"),
		).not.toBeNull();
		const textInner = container.querySelector(".sinitsa-slide-text");
		expect(textInner?.textContent).toBe("Second Hint");
	});

	it("renders a single slide", () => {
		const item = makeItem({
			slides: [textSlide("Only Hint")],
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Only Hint");
	});

	it("advances forward and wraps backward around slides on chevron clicks", () => {
		const item = makeItem({
			slides: [textSlide("First"), textSlide("Third")],
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		const buttons = container.querySelectorAll("button.sinitsa-nav-button");
		expect(buttons).toHaveLength(2);
		const leftButton = buttons[0] as HTMLButtonElement;
		const rightButton = buttons[1] as HTMLButtonElement;

		const getSlideText = () =>
			container.querySelector(".sinitsa-slide-text")?.textContent;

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

	it("renders an img for image slide content and text div for text slide content", () => {
		const item = makeItem({
			slides: [
				{
					label: "Image",
					content: {
						kind: "image",
						src: "app://local/images/diagram.png",
						alt: "Item Image",
					},
				},
				textSlide("Plain text slide"),
			],
		});
		const { container } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		const img = container.querySelector(
			"img.sinitsa-slide-image",
		) as HTMLImageElement | null;
		expect(img).not.toBeNull();
		expect(img?.getAttribute("alt")).toBe("Item Image");
		expect(img?.getAttribute("src")).toBe("app://local/images/diagram.png");
		expect(container.querySelector(".sinitsa-slide-text")).toBeNull();

		const buttons = container.querySelectorAll("button.sinitsa-nav-button");
		fireEvent.click(buttons[1] as HTMLButtonElement);

		expect(container.querySelector("img.sinitsa-slide-image")).toBeNull();
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Plain text slide");
	});

	it("calls onClickItem with event and item.file.path when clicking .sinitsa-slide", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/target.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const textContainer = container.querySelector(
			".sinitsa-slide",
		) as HTMLElement;
		fireEvent.click(textContainer);

		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[0]).toBeInstanceOf(Event);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("folder/target.md");
	});

	it("handles zero slides safely when clicking chevron buttons", () => {
		const item = makeItem({ slides: [] });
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
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("");

		fireEvent.click(nextButton);
		fireEvent.click(prevButton);

		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("");

		// If slides later appear, index remains valid (not NaN)
		rerender(
			<Carousel
				item={makeItem({ slides: [textSlide("Recovered Hint")] })}
				onClickItem={vi.fn()}
			/>,
		);
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Recovered Hint");
	});

	it("clamps active slide index when slides shrink on rerender", () => {
		const threeSlideItem = makeItem();
		const { container, rerender } = render(
			<Carousel item={threeSlideItem} onClickItem={vi.fn()} />,
		);

		const nextButton = container.querySelector(
			'button[aria-label="Next hint"]',
		) as HTMLButtonElement;
		const getSlideText = () =>
			container.querySelector(".sinitsa-slide-text")?.textContent;

		// Advance to index 2 ("Hint 3")
		fireEvent.click(nextButton);
		fireEvent.click(nextButton);
		expect(getSlideText()).toBe("Hint 3");

		// Shrink to 2 slides: index 2 wraps via 2 % 2 = 0 ("Hint 1") instead of out-of-bounds undefined
		const twoSlideItem = makeItem({
			slides: [textSlide("Hint 1"), textSlide("Hint 2")],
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

		const buttons = container.querySelectorAll("button.sinitsa-nav-button");
		expect(buttons).toHaveLength(2);
		expect(buttons[0]?.getAttribute("type")).toBe("button");
		expect(buttons[0]?.getAttribute("aria-label")).toBe("Previous hint");
		expect(buttons[1]?.getAttribute("type")).toBe("button");
		expect(buttons[1]?.getAttribute("aria-label")).toBe("Next hint");
	});

	it("activates .sinitsa-slide via Enter and Space keys", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/keyboard.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const textContainer = container.querySelector(
			".sinitsa-slide",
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
