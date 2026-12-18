import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { Carousel } from "./Carousel";
import { SinitsaEvent } from "../events";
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
		slides: [
			textSlide("Hint 1", "Front"),
			textSlide("Hint 2", "Reading"),
			textSlide("Hint 3", "Meaning"),
		],
		...overrides,
	};
}

describe("Carousel", () => {
	it("starts at the first defined slide and exposes data-sinitsa-slides", () => {
		const item = makeItem({
			slides: [textSlide("Second Hint", "H2"), textSlide("Third Hint", "H3")],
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

	it("hides chevron buttons when there is 0 or 1 slide", () => {
		const { container, rerender } = render(
			<Carousel item={makeItem({ slides: [] })} onClickItem={vi.fn()} />,
		);

		expect(container.querySelectorAll("button.sinitsa-nav-button")).toHaveLength(
			0,
		);

		rerender(
			<Carousel
				item={makeItem({ slides: [textSlide("Only Hint")] })}
				onClickItem={vi.fn()}
			/>,
		);

		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Only Hint");
		expect(container.querySelectorAll("button.sinitsa-nav-button")).toHaveLength(
			0,
		);
	});

	it("renders per-card empty state when slides are empty and recovers if slides appear", () => {
		const item = makeItem({ slides: [] });
		const { container, rerender } = render(
			<Carousel item={item} onClickItem={vi.fn()} />,
		);

		expect(container.querySelector(".sinitsa-card-empty")?.textContent).toBe(
			"Hint 1–3 are empty for this note.",
		);
		expect(container.querySelector(".sinitsa-slide")).toBeNull();
		expect(container.querySelectorAll("button.sinitsa-nav-button")).toHaveLength(
			0,
		);

		rerender(
			<Carousel
				item={makeItem({ slides: [textSlide("Recovered Hint")] })}
				onClickItem={vi.fn()}
			/>,
		);
		expect(container.querySelector(".sinitsa-card-empty")).toBeNull();
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Recovered Hint");
	});

	it("shows slide label, position indicator, and active dot", () => {
		const { container } = render(
			<Carousel item={makeItem()} onClickItem={vi.fn()} />,
		);

		expect(container.querySelector(".sinitsa-slide-label")?.textContent).toBe(
			"Front",
		);
		expect(
			container.querySelector(".sinitsa-slide-position")?.textContent,
		).toBe("1 / 3");
		const dots = container.querySelectorAll(".sinitsa-slide-dot");
		expect(dots).toHaveLength(3);
		expect(dots[0]?.classList.contains("is-active")).toBe(true);
		expect(dots[1]?.classList.contains("is-active")).toBe(false);

		const nextButton = container.querySelector(
			'button[aria-label="Next hint"]',
		) as HTMLButtonElement;
		fireEvent.click(nextButton);

		expect(container.querySelector(".sinitsa-slide-label")?.textContent).toBe(
			"Reading",
		);
		expect(
			container.querySelector(".sinitsa-slide-position")?.textContent,
		).toBe("2 / 3");
		expect(dots[0]?.classList.contains("is-active")).toBe(false);
		expect(dots[1]?.classList.contains("is-active")).toBe(true);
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

	it("toggles is-image class on .sinitsa-card-body only when current slide is an image", () => {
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

		const cardBody = container.querySelector(".sinitsa-card-body") as HTMLElement;
		expect(cardBody.classList.contains("is-image")).toBe(true);

		const img = container.querySelector(
			"img.sinitsa-slide-image",
		) as HTMLImageElement | null;
		expect(img).not.toBeNull();
		expect(img?.getAttribute("alt")).toBe("Item Image");
		expect(img?.getAttribute("src")).toBe("app://local/images/diagram.png");
		expect(container.querySelector(".sinitsa-slide-text")).toBeNull();

		const buttons = container.querySelectorAll("button.sinitsa-nav-button");
		fireEvent.click(buttons[1] as HTMLButtonElement);

		expect(cardBody.classList.contains("is-image")).toBe(false);
		expect(container.querySelector("img.sinitsa-slide-image")).toBeNull();
		expect(
			container.querySelector(".sinitsa-slide-text")?.textContent,
		).toBe("Plain text slide");
	});

	it("advances slide on plain click and calls onClickItem on mod-click", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/target.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const slideEl = container.querySelector(".sinitsa-slide") as HTMLElement;
		const getSlideText = () =>
			container.querySelector(".sinitsa-slide-text")?.textContent;

		expect(getSlideText()).toBe("Hint 1");

		fireEvent.click(slideEl);
		expect(onClickItem).not.toHaveBeenCalled();
		expect(getSlideText()).toBe("Hint 2");

		fireEvent.click(slideEl, { metaKey: true });
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[0]).toBeInstanceOf(Event);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("folder/target.md");
		expect(getSlideText()).toBe("Hint 2");
	});

	it("calls onClickItem when clicking the open-note button", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/open-btn.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const openButton = container.querySelector(
			'button[aria-label="Open note"]',
		) as HTMLButtonElement;
		expect(openButton).not.toBeNull();
		expect(openButton.getAttribute("title")).toBe("Open note");

		fireEvent.click(openButton);
		expect(onClickItem).toHaveBeenCalledTimes(1);
		expect(onClickItem.mock.calls[0]?.[1]).toBe("folder/open-btn.md");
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

	it("navigates slides via Enter, Space, ArrowRight, and ArrowLeft keys", () => {
		const onClickItem = vi.fn();
		const item = makeItem({ file: createMockFile("folder/keyboard.md") });
		const { container } = render(
			<Carousel item={item} onClickItem={onClickItem} />,
		);

		const slideEl = container.querySelector(".sinitsa-slide") as HTMLElement;
		const cardBody = container.querySelector(".sinitsa-card-body") as HTMLElement;
		const getSlideText = () =>
			container.querySelector(".sinitsa-slide-text")?.textContent;

		expect(slideEl.getAttribute("role")).toBe("button");
		expect(slideEl.getAttribute("tabindex")).toBe("0");
		expect(getSlideText()).toBe("Hint 1");

		fireEvent.keyDown(slideEl, { key: "Enter" });
		expect(getSlideText()).toBe("Hint 2");
		expect(onClickItem).not.toHaveBeenCalled();

		const spaceEvent = new KeyboardEvent("keydown", {
			key: " ",
			bubbles: true,
			cancelable: true,
		});
		fireEvent(slideEl, spaceEvent);
		expect(spaceEvent.defaultPrevented).toBe(true);
		expect(getSlideText()).toBe("Hint 3");
		expect(onClickItem).not.toHaveBeenCalled();

		fireEvent.keyDown(cardBody, { key: "ArrowRight" });
		expect(getSlideText()).toBe("Hint 1");

		fireEvent.keyDown(cardBody, { key: "ArrowLeft" });
		expect(getSlideText()).toBe("Hint 3");

		fireEvent.keyDown(slideEl, { key: "Escape" });
		expect(getSlideText()).toBe("Hint 3");
		expect(onClickItem).not.toHaveBeenCalled();
	});

	it("advances and rewinds slides on SinitsaEvent.nextHint and SinitsaEvent.prevHint", () => {
		const { container } = render(
			<Carousel item={makeItem()} onClickItem={vi.fn()} />,
		);

		const root = container.querySelector(
			"[data-sinitsa-slides]",
		) as HTMLElement;
		const getSlideText = () =>
			container.querySelector(".sinitsa-slide-text")?.textContent;

		expect(getSlideText()).toBe("Hint 1");

		fireEvent(root, new CustomEvent(SinitsaEvent.nextHint));
		expect(getSlideText()).toBe("Hint 2");

		fireEvent(root, new CustomEvent(SinitsaEvent.prevHint));
		expect(getSlideText()).toBe("Hint 1");

		fireEvent(root, new CustomEvent(SinitsaEvent.prevHint));
		expect(getSlideText()).toBe("Hint 3");
	});
});
