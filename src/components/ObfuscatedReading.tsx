import { ChevronLeftIcon, ChevronRightIcon } from "../Icons";
import { ObfuscatedItem } from "../store";
import { JSX } from "preact";
import { useCallback, useMemo, useState } from "preact/hooks";

type CarouselProps = {
	item: ObfuscatedItem;
	onClickItem: (event: MouseEvent, filePath: string) => void;
};

export const ObfuscatedReading = ({
	item,
	onClickItem,
}: CarouselProps): JSX.Element => {
	const [index, setIndex] = useState(0);
	const readingSlide = useMemo(() => {
		if (!item.readings) {
			return "";
		}

		const readings = item.readings.split(",")
		const randomIndex = Math.floor(Math.random() * readings.length);
		const revealedChar = item.answer?.[randomIndex] ?? "";
		readings[randomIndex] = revealedChar;
		return readings.join("");
	}, [item.readings]);
	const answerSlide = useMemo(() => item.answer ?? "", [item.answer]);

	const shiftIndex = useCallback(
		(d: number) => {
			setIndex((index) => (index + 2 + d) % 2);
		},
		[],
	);

	const slide = [readingSlide, answerSlide][index];
	return (
		<div className="bases-list-entry-body">
			<button
				className="base-list-entry-body-button"
				onClick={() => shiftIndex(-1)}
			>
				<ChevronLeftIcon />
			</button>
			<div
				className="base-list-entry-text"
				onClick={(event) => onClickItem(event, item.file.path)}
			>
				{slide?.startsWith("app://") ? (
					<img
						src={slide}
						alt="Item Image"
						className="base-list-entry-image"
					/>
				) : (
					<div className="base-list-entry-text-inner">{slide}</div>
				)}
			</div>
			<button
				className="base-list-entry-body-button"
				onClick={() => shiftIndex(1)}
			>
				<ChevronRightIcon />
			</button>
		</div>
	);
};
