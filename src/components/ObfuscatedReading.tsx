import { ChevronLeftIcon, ChevronRightIcon } from "../Icons";
import { ObfuscatedItem, SlideContent as SlideContentType } from "../store";
import { JSX } from "preact";
import { useCallback, useMemo, useState } from "preact/hooks";
import { SlideContent } from "./SlideContent";

type ObfuscatedReadingProps = {
	item: ObfuscatedItem;
	onClickItem: (event: MouseEvent, filePath: string) => void;
};

export const ObfuscatedReading = ({
	item,
	onClickItem,
}: ObfuscatedReadingProps): JSX.Element => {
	const [index, setIndex] = useState(0);
	const readingSlide = useMemo(() => {
		if (!item.readings) {
			return "";
		}
		if (item.readings.startsWith("app://")) {
			return item.readings;
		}

		const readings = item.readings.split(",");
		while (readings.length <= item.index) {
			readings.push("-");
		}
		const revealedChar = item.answer?.[item.index] ?? "";
		readings[item.index] = revealedChar;
		return readings.join("");
	}, [item.readings, item.index, item.answer]);
	const answerSlide = useMemo(() => item.answer ?? "", [item.answer]);

	const shiftIndex = useCallback(
		(d: number) => {
			setIndex((index) => (index + 2 + d) % 2);
		},
		[],
	);

	const slide = [readingSlide, answerSlide][index];
	const slideContent: SlideContentType = slide?.startsWith("app://")
		? { kind: "image", src: slide, alt: "Item Image" }
		: { kind: "text", text: slide ?? "" };

	return (
		<div className="sinitsa-card-body" data-sinitsa-slides>
			<button
				type="button"
				aria-label="Previous slide"
				className="sinitsa-nav-button"
				onClick={() => shiftIndex(-1)}
			>
				<ChevronLeftIcon />
			</button>
			<div
				className="sinitsa-slide"
				role="button"
				tabIndex={0}
				onClick={(event) => onClickItem(event, item.file.path)}
				onKeyDown={(event) => {
					if (event.key === "Enter" || event.key === " ") {
						if (event.key === " ") {
							event.preventDefault();
						}
						onClickItem(event as unknown as MouseEvent, item.file.path);
					}
				}}
			>
				<SlideContent content={slideContent} />
			</div>
			<button
				type="button"
				aria-label="Next slide"
				className="sinitsa-nav-button"
				onClick={() => shiftIndex(1)}
			>
				<ChevronRightIcon />
			</button>
		</div>
	);
};
