import { render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { SlideContent } from "./SlideContent";

describe("SlideContent", () => {
	it("renders text content inside .sinitsa-slide-text", () => {
		const { container } = render(
			<SlideContent content={{ kind: "text", text: "Hello world" }} />,
		);

		const el = container.querySelector(".sinitsa-slide-text");
		expect(el).not.toBeNull();
		expect(el?.textContent).toBe("Hello world");
	});

	it("renders image content as img.sinitsa-slide-image with src and alt", () => {
		const { container } = render(
			<SlideContent
				content={{
					kind: "image",
					src: "app://local/images/bird.png",
					alt: "Bird",
				}}
			/>,
		);

		const img = container.querySelector(
			"img.sinitsa-slide-image",
		) as HTMLImageElement | null;
		expect(img).not.toBeNull();
		expect(img?.getAttribute("src")).toBe("app://local/images/bird.png");
		expect(img?.getAttribute("alt")).toBe("Bird");
	});

	it("renders missing-image placeholder with icon, label, and path tooltip", () => {
		const { container } = render(
			<SlideContent
				content={{ kind: "missing-image", path: "images/missing.png" }}
			/>,
		);

		const el = container.querySelector(".sinitsa-slide-missing-image");
		expect(el).not.toBeNull();
		expect(el?.getAttribute("title")).toBe("images/missing.png");
		expect(el?.textContent).toContain("Image not found");
		expect(el?.querySelector("svg.lucide-image-off")).not.toBeNull();
	});

	it("renders rich content via content.render(el) on mount and update, and falls back to text if render throws", () => {
		const renderFirst = vi.fn((el: HTMLElement) => {
			const anchor = document.createElement("a");
			anchor.textContent = "First link";
			el.appendChild(anchor);
		});
		const { container, rerender } = render(
			<SlideContent
				content={{
					kind: "rich",
					text: "[[First link]]",
					render: renderFirst,
				}}
			/>,
		);

		const el = container.querySelector(".sinitsa-slide-text");
		expect(el).not.toBeNull();
		expect(renderFirst).toHaveBeenCalledTimes(1);
		expect(renderFirst).toHaveBeenCalledWith(el);
		expect(el?.querySelector("a")?.textContent).toBe("First link");

		const renderSecond = vi.fn((target: HTMLElement) => {
			const span = document.createElement("span");
			span.textContent = "Updated rich";
			target.appendChild(span);
		});
		rerender(
			<SlideContent
				content={{
					kind: "rich",
					text: "Updated",
					render: renderSecond,
				}}
			/>,
		);

		expect(renderSecond).toHaveBeenCalledTimes(1);
		expect(renderSecond).toHaveBeenCalledWith(el);
		expect(el?.querySelector("a")).toBeNull();
		expect(el?.querySelector("span")?.textContent).toBe("Updated rich");

		const throwingRender = vi.fn(() => {
			throw new Error("render failed");
		});
		rerender(
			<SlideContent
				content={{
					kind: "rich",
					text: "Fallback text",
					render: throwingRender,
				}}
			/>,
		);

		expect(throwingRender).toHaveBeenCalledTimes(1);
		expect(el?.textContent).toBe("Fallback text");
	});
});
