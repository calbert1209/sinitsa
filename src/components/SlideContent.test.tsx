import { render } from "@testing-library/preact";
import { describe, expect, it } from "vitest";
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

	it("renders rich fallback with text", () => {
		const { container } = render(
			<SlideContent
				content={{
					kind: "rich",
					text: "Rich text",
					render: () => {},
				}}
			/>,
		);

		const el = container.querySelector(".sinitsa-slide-text");
		expect(el).not.toBeNull();
		expect(el?.textContent).toBe("Rich text");
	});
});
