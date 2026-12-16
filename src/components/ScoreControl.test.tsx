import { fireEvent, render } from "@testing-library/preact";
import type { TFile } from "obsidian";
import { describe, expect, it, vi } from "vitest";
import { createMockFile } from "../../test/factories";
import type { BaseItem } from "../store";
import { ScoreControl } from "./ScoreControl";

describe("ScoreControl", () => {
	it("renders the footer with item.score inside .base-list-entry-score", () => {
		const file = createMockFile("notes/sample.md");
		const item: BaseItem = { file, score: 42 };
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container } = render(
			<ScoreControl item={item} index={2} onChangeScore={onChangeScore} />,
		);

		const footer = container.querySelector(".base-list-entry-footer");
		expect(footer).not.toBeNull();

		const scoreEl = footer?.querySelector(".base-list-entry-score") ?? null;
		expect(scoreEl).not.toBeNull();
		expect(scoreEl?.textContent).toBe("42");
	});

	it("renders 4 score adjust buttons calling onChangeScore with -5, -1, 1, and 5 in order", () => {
		const file = createMockFile("notes/sample.md");
		const item: BaseItem = { file, score: 10 };
		const index = 3;
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container } = render(
			<ScoreControl item={item} index={index} onChangeScore={onChangeScore} />,
		);

		const buttons = container.querySelectorAll(
			"button.base-list-score-adjust-button",
		);
		expect(buttons).toHaveLength(4);

		const expectedLabels = [
			"Decrease score by 5",
			"Decrease score by 1",
			"Increase score by 1",
			"Increase score by 5",
		];
		Array.from(buttons).forEach((button, idx) => {
			expect(button.getAttribute("type")).toBe("button");
			expect(button.getAttribute("aria-label")).toBe(expectedLabels[idx]);
			fireEvent.click(button);
		});

		expect(onChangeScore).toHaveBeenCalledTimes(4);
		expect(onChangeScore).toHaveBeenNthCalledWith(1, index, file, -5);
		expect(onChangeScore).toHaveBeenNthCalledWith(2, index, file, -1);
		expect(onChangeScore).toHaveBeenNthCalledWith(3, index, file, 1);
		expect(onChangeScore).toHaveBeenNthCalledWith(4, index, file, 5);
	});
});
