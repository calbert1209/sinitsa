import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { Header } from "./Header";

describe("Header", () => {
	it("renders sample context and enabled Shuffle button when shown < total, and invokes onShuffle on click", () => {
		const onShuffle = vi.fn();
		const { container } = render(
			<Header onShuffle={onShuffle} shown={3} total={10} />,
		);

		const header = container.querySelector(".sinitsa-header");
		expect(header).not.toBeNull();
		expect(
			header?.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 3 of 10");

		const button = header?.querySelector("button") ?? null;
		expect(button).not.toBeNull();
		expect(button?.disabled).toBe(false);
		expect(button?.getAttribute("type")).toBe("button");
		expect(button?.getAttribute("aria-label")).toBe("Shuffle");
		expect(button?.getAttribute("title")).toBeNull();
		expect(button?.textContent).toContain("Shuffle");

		const icon = button?.querySelector("svg.lucide-dices") ?? null;
		expect(icon).not.toBeNull();

		if (button) {
			fireEvent.click(button);
		}
		expect(onShuffle).toHaveBeenCalledTimes(1);
	});

	it('disables Shuffle button with "All items shown" when shown >= total', () => {
		const onShuffle = vi.fn();
		const { container } = render(
			<Header onShuffle={onShuffle} shown={5} total={5} />,
		);

		expect(
			container.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 5 of 5");

		const button = container.querySelector("button");
		expect(button).not.toBeNull();
		expect(button?.disabled).toBe(true);
		expect(button?.getAttribute("title")).toBe("All items shown");
		expect(button?.getAttribute("aria-label")).toBe("All items shown");
	});

	it('disables Shuffle button with "No items to shuffle" when total === 0', () => {
		const onShuffle = vi.fn();
		const { container } = render(
			<Header onShuffle={onShuffle} shown={0} total={0} />,
		);

		expect(
			container.querySelector(".sinitsa-sample-context")?.textContent,
		).toBe("Showing 0 of 0");

		const button = container.querySelector("button");
		expect(button).not.toBeNull();
		expect(button?.disabled).toBe(true);
		expect(button?.getAttribute("title")).toBe("No items to shuffle");
		expect(button?.getAttribute("aria-label")).toBe("No items to shuffle");
	});

	it("renders nothing when onShuffle is omitted", () => {
		const { container } = render(<Header shown={4} total={4} />);

		expect(container.querySelector(".sinitsa-header")).toBeNull();
		expect(container.firstChild).toBeNull();
	});
});
