import { ChevronLeftIcon, ChevronRightIcon } from "../Icons";
import { Item } from "../store";
import { JSX } from "preact";
import { useCallback, useState } from "preact/hooks";
import { SlideContent } from "./SlideContent";

type CarouselProps = {
	item: Item;
	onClickItem: (event: MouseEvent, filePath: string) => void;
};

export const Carousel = ({
	item,
	onClickItem,
}: CarouselProps): JSX.Element => {
	const [index, setIndex] = useState(0);
	const slides = item.slides;

	const shiftIndex = useCallback(
		(d: number) => {
			if (slides.length === 0) {
				return;
			}
			setIndex((index) => (index + slides.length + d) % slides.length);
		},
		[slides.length],
	);

	const safeIndex = slides.length === 0 ? 0 : index % slides.length;
	const slide = slides[safeIndex];
	return (
		<div className="sinitsa-card-body" data-sinitsa-slides>
			<button
				type="button"
				aria-label="Previous hint"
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
				{slide ? (
					<SlideContent content={slide.content} />
				) : (
					<div className="sinitsa-slide-text" />
				)}
			</div>
			<button
				type="button"
				aria-label="Next hint"
				className="sinitsa-nav-button"
				onClick={() => shiftIndex(1)}
			>
				<ChevronRightIcon />
			</button>
		</div>
	);
};
