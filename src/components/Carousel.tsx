import { ChevronLeftIcon, ChevronRightIcon } from "../Icons";
import { Item } from "../store";
import { JSX } from "preact";
import { useCallback, useMemo, useState } from "preact/hooks";

type CarouselProps = {
	item: Item;
	onClickItem: (event: MouseEvent, filePath: string) => void;
};

export const Carousel = ({
	item,
	onClickItem,
}: CarouselProps): JSX.Element => {
	const [index, setIndex] = useState(0);
	const slides = useMemo(
		() =>
			[item.hint1, item.hint2, item.hint3].filter(
				(v): v is string => v !== undefined,
			),
		[item],
	);

	const shiftIndex = useCallback(
		(d: number) => {
			if (slides.length === 0) {
				return;
			}
			setIndex((index) => (index + slides.length + d) % slides.length);
		},
		[slides],
	);

	const safeIndex = slides.length === 0 ? 0 : index % slides.length;
	const slide = slides[safeIndex];
	return (
		<div className="bases-list-entry-body">
			<button
				type="button"
				aria-label="Previous hint"
				className="base-list-entry-body-button"
				onClick={() => shiftIndex(-1)}
			>
				<ChevronLeftIcon />
			</button>
			<div
				className="base-list-entry-text"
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
				type="button"
				aria-label="Next hint"
				className="base-list-entry-body-button"
				onClick={() => shiftIndex(1)}
			>
				<ChevronRightIcon />
			</button>
		</div>
	);
};
