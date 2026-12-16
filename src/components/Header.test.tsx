import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { Header } from "./Header";

describe("Header", () => {
	it("renders header with Shuffle button and dice icon when onShuffle is passed, and invokes onShuffle on click", () => {
		const onShuffle = vi.fn();
		const { container } = render(<Header onShuffle={onShuffle} />);

		const header = container.querySelector(".bases-list-group-header");
		expect(header).not.toBeNull();

		const button = header?.querySelector("button") ?? null;
		expect(button).not.toBeNull();
		expect(button?.getAttribute("type")).toBe("button");
		expect(button?.getAttribute("aria-label")).toBe("Shuffle");
		expect(button?.textContent).toContain("Shuffle");

		const icon = button?.querySelector("svg.lucide-dices") ?? null;
		expect(icon).not.toBeNull();

		if (button) {
			fireEvent.click(button);
		}
		expect(onShuffle).toHaveBeenCalledTimes(1);
	});

	it("renders header without any button when onShuffle is omitted", () => {
		const { container } = render(<Header />);

		const header = container.querySelector(".bases-list-group-header");
		expect(header).not.toBeNull();
		expect(header?.querySelector("button")).toBeNull();
	});
});
