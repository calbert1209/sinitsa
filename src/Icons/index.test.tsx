import { render } from "@testing-library/preact";
import { describe, expect, it } from "vitest";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	ChevronsLeftIcon,
	ChevronsRightIcon,
	DiceIcon,
} from "./index";

describe("Icons", () => {
	it.each([
		{ name: "DiceIcon", Component: DiceIcon, expectedClass: "lucide-dices" },
		{
			name: "ChevronsLeftIcon",
			Component: ChevronsLeftIcon,
			expectedClass: "lucide-chevrons-left",
		},
		{
			name: "ChevronLeftIcon",
			Component: ChevronLeftIcon,
			expectedClass: "lucide-chevron-left",
		},
		{
			name: "ChevronRightIcon",
			Component: ChevronRightIcon,
			expectedClass: "lucide-chevron-right",
		},
		{
			name: "ChevronsRightIcon",
			Component: ChevronsRightIcon,
			expectedClass: "lucide-chevrons-right",
		},
	])(
		"renders $name as an svg with svg-icon and $expectedClass classes",
		({ Component, expectedClass }) => {
			const { container } = render(<Component />);
			const svg = container.querySelector("svg");

			expect(svg).not.toBeNull();
			expect(svg?.tagName.toLowerCase()).toBe("svg");
			expect(svg?.classList.contains("svg-icon")).toBe(true);
			expect(svg?.classList.contains(expectedClass)).toBe(true);
			expect(svg?.getAttribute("aria-hidden")).toBe("true");
		},
	);
});
