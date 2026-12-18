import { act, fireEvent, render } from "@testing-library/preact";
import type { TFile } from "obsidian";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMockFile } from "../../test/factories";
import type { BaseItem } from "../store";
import { ScoreControl } from "./ScoreControl";

describe("ScoreControl", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("renders the footer with item.score inside .sinitsa-score-value", () => {
		const file = createMockFile("notes/sample.md");
		const item: BaseItem = { file, score: 42 };
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container } = render(
			<ScoreControl item={item} index={2} onChangeScore={onChangeScore} />,
		);

		const footer = container.querySelector(".sinitsa-score");
		expect(footer).not.toBeNull();

		const scoreEl = footer?.querySelector(".sinitsa-score-value") ?? null;
		expect(scoreEl).not.toBeNull();
		expect(scoreEl?.textContent).toBe("42");
		expect(scoreEl?.classList.contains("is-pulsing")).toBe(false);
	});

	it("renders 4 distinct text buttons with aria-labels and tooltips calling onChangeScore with -5, -1, 1, and 5", () => {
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
			"button.sinitsa-score-button",
		);
		expect(buttons).toHaveLength(4);

		const expectedTexts = ["−5", "−1", "+1", "+5"];
		const expectedLabels = [
			"Decrease score by 5",
			"Decrease score by 1",
			"Increase score by 1",
			"Increase score by 5",
		];
		Array.from(buttons).forEach((button, idx) => {
			expect(button.getAttribute("type")).toBe("button");
			expect(button.textContent).toBe(expectedTexts[idx]);
			expect(button.getAttribute("aria-label")).toBe(expectedLabels[idx]);
			expect(button.getAttribute("title")).toBe(expectedLabels[idx]);
			fireEvent.click(button);
		});

		expect(onChangeScore).toHaveBeenCalledTimes(4);
		expect(onChangeScore).toHaveBeenNthCalledWith(1, index, file, -5);
		expect(onChangeScore).toHaveBeenNthCalledWith(2, index, file, -1);
		expect(onChangeScore).toHaveBeenNthCalledWith(3, index, file, 1);
		expect(onChangeScore).toHaveBeenNthCalledWith(4, index, file, 5);
	});

	it("supports custom smallStep and largeStep props", () => {
		const file = createMockFile("notes/sample.md");
		const item: BaseItem = { file, score: 10 };
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container } = render(
			<ScoreControl
				item={item}
				index={0}
				onChangeScore={onChangeScore}
				smallStep={2}
				largeStep={10}
			/>,
		);

		const buttons = container.querySelectorAll("button.sinitsa-score-button");
		expect(Array.from(buttons).map((b) => b.textContent)).toEqual([
			"−10",
			"−2",
			"+2",
			"+10",
		]);
		expect(
			Array.from(buttons).map((b) => b.getAttribute("title")),
		).toEqual([
			"Decrease score by 10",
			"Decrease score by 2",
			"Increase score by 2",
			"Increase score by 10",
		]);

		Array.from(buttons).forEach((b) => fireEvent.click(b));
		expect(onChangeScore).toHaveBeenNthCalledWith(1, 0, file, -10);
		expect(onChangeScore).toHaveBeenNthCalledWith(2, 0, file, -2);
		expect(onChangeScore).toHaveBeenNthCalledWith(3, 0, file, 2);
		expect(onChangeScore).toHaveBeenNthCalledWith(4, 0, file, 10);
	});

	it("renders progress bar width based on min, max, and clamping", () => {
		const file = createMockFile("notes/sample.md");
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container, rerender } = render(
			<ScoreControl
				item={{ file, score: 15 }}
				index={0}
				onChangeScore={onChangeScore}
				min={10}
				max={30}
			/>,
		);

		const getFillWidth = () =>
			(
				container.querySelector(".sinitsa-score-bar-fill") as HTMLElement | null
			)?.style.width;

		expect(container.querySelector(".sinitsa-score-bar")).not.toBeNull();
		expect(getFillWidth()).toBe("25%");

		rerender(
			<ScoreControl
				item={{ file, score: 5 }}
				index={0}
				onChangeScore={onChangeScore}
				min={10}
				max={30}
			/>,
		);
		expect(getFillWidth()).toBe("0%");

		rerender(
			<ScoreControl
				item={{ file, score: 50 }}
				index={0}
				onChangeScore={onChangeScore}
				min={10}
				max={30}
			/>,
		);
		expect(getFillWidth()).toBe("100%");

		rerender(
			<ScoreControl
				item={{ file, score: 15 }}
				index={0}
				onChangeScore={onChangeScore}
				min={20}
				max={20}
			/>,
		);
		expect(getFillWidth()).toBe("0%");
	});

	it("applies .is-pulsing on score change and clears it after 400ms", () => {
		vi.useFakeTimers();
		const file = createMockFile("notes/sample.md");
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container, rerender } = render(
			<ScoreControl
				item={{ file, score: 50 }}
				index={0}
				onChangeScore={onChangeScore}
			/>,
		);

		const scoreEl = () => container.querySelector(".sinitsa-score-value");
		expect(scoreEl()?.classList.contains("is-pulsing")).toBe(false);

		rerender(
			<ScoreControl
				item={{ file, score: 55 }}
				index={0}
				onChangeScore={onChangeScore}
			/>,
		);
		expect(scoreEl()?.classList.contains("is-pulsing")).toBe(true);

		act(() => {
			vi.advanceTimersByTime(400);
		});
		expect(scoreEl()?.classList.contains("is-pulsing")).toBe(false);
	});

	it("handles negative min/max ranges and exposes ARIA progressbar attributes", () => {
		const file = createMockFile("notes/negative.md");
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container } = render(
			<ScoreControl
				item={{ file, score: 0 }}
				index={0}
				onChangeScore={onChangeScore}
				min={-10}
				max={10}
			/>,
		);

		const bar = container.querySelector(".sinitsa-score-bar");
		expect(bar?.getAttribute("role")).toBe("progressbar");
		expect(bar?.getAttribute("aria-valuemin")).toBe("-10");
		expect(bar?.getAttribute("aria-valuemax")).toBe("10");
		expect(bar?.getAttribute("aria-valuenow")).toBe("0");
		expect(bar?.getAttribute("aria-valuetext")).toBe("0 of -10 to 10");

		const fill = container.querySelector(
			".sinitsa-score-bar-fill",
		) as HTMLElement;
		expect(fill.style.width).toBe("50%");
	});

	it("falls back to default steps when non-positive or non-finite steps are passed", () => {
		const file = createMockFile("notes/steps.md");
		const onChangeScore = vi.fn<
			(i: number, f: TFile, d: number) => Promise<void>
		>(async () => {});

		const { container } = render(
			<ScoreControl
				item={{ file, score: 10 }}
				index={0}
				onChangeScore={onChangeScore}
				smallStep={0}
				largeStep={-3}
			/>,
		);

		const buttons = container.querySelectorAll("button.sinitsa-score-button");
		expect(Array.from(buttons).map((b) => b.textContent)).toEqual([
			"−5",
			"−1",
			"+1",
			"+5",
		]);
	});
});
