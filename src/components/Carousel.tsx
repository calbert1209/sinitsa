import { Keymap } from "obsidian";
import { JSX } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { SinitsaEvent } from "../events";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	ExternalLinkIcon,
} from "../Icons";
import { Item } from "../store";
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
	const rootRef = useRef<HTMLDivElement>(null);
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

	useEffect(() => {
		const el = rootRef.current;
		if (!el) {
			return;
		}
		const handleNext = () => shiftIndex(1);
		const handlePrev = () => shiftIndex(-1);
		el.addEventListener(SinitsaEvent.nextHint, handleNext);
		el.addEventListener(SinitsaEvent.prevHint, handlePrev);
		return () => {
			el.removeEventListener(SinitsaEvent.nextHint, handleNext);
			el.removeEventListener(SinitsaEvent.prevHint, handlePrev);
		};
	}, [shiftIndex]);

	const safeIndex = slides.length === 0 ? 0 : index % slides.length;
	const slide = slides[safeIndex];
	const isImage = slide?.content.kind === "image";

	const handleRootKeyDown = (event: KeyboardEvent) => {
		if (event.key === "ArrowRight") {
			event.preventDefault();
			shiftIndex(1);
		} else if (event.key === "ArrowLeft") {
			event.preventDefault();
			shiftIndex(-1);
		}
	};

	const handleSlideClick = (event: MouseEvent) => {
		if (Keymap.isModEvent(event)) {
			onClickItem(event, item.file.path);
			return;
		}
		shiftIndex(1);
	};

	const handleSlideKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Enter" || event.key === " ") {
			if (event.key === " ") {
				event.preventDefault();
			}
			shiftIndex(1);
		}
	};

	const openNoteButton = (
		<button
			type="button"
			className="sinitsa-open-note-button"
			aria-label="Open note"
			title="Open note"
			onClick={(event) => onClickItem(event, item.file.path)}
		>
			<ExternalLinkIcon />
		</button>
	);

	return (
		<div
			ref={rootRef}
			className={`sinitsa-card-body sinitsa-carousel${isImage ? " is-image" : ""}`}
			data-sinitsa-slides
			onKeyDown={handleRootKeyDown}
		>
			{slide ? (
				<>
					<div className="sinitsa-slide-meta">
						<div className="sinitsa-slide-meta-info">
							{slide.label && (
								<span className="sinitsa-slide-label">
									{slide.label}
								</span>
							)}
							<span className="sinitsa-slide-position">
								{safeIndex + 1} / {slides.length}
							</span>
							{slides.length > 1 && (
								<div
									className="sinitsa-slide-dots"
									aria-hidden="true"
								>
									{slides.map((_, i) => (
										<button
											key={i}
											type="button"
											tabIndex={-1}
											className={`sinitsa-slide-dot${i === safeIndex ? " is-active" : ""}`}
											onClick={() => setIndex(i)}
										/>
									))}
								</div>
							)}
						</div>
						{openNoteButton}
					</div>
					<div className="sinitsa-carousel-stage">
						{slides.length > 1 && (
							<button
								type="button"
								aria-label="Previous hint"
								className="sinitsa-nav-button"
								onClick={() => shiftIndex(-1)}
							>
								<ChevronLeftIcon />
							</button>
						)}
						<div
							className="sinitsa-slide"
							role="button"
							tabIndex={0}
							onClick={handleSlideClick}
							onKeyDown={handleSlideKeyDown}
						>
							<SlideContent content={slide.content} />
						</div>
						{slides.length > 1 && (
							<button
								type="button"
								aria-label="Next hint"
								className="sinitsa-nav-button"
								onClick={() => shiftIndex(1)}
							>
								<ChevronRightIcon />
							</button>
						)}
					</div>
				</>
			) : (
				<div className="sinitsa-carousel-stage">
					<div className="sinitsa-card-empty">
						Hint 1–3 are empty for this note.
					</div>
					{openNoteButton}
				</div>
			)}
		</div>
	);
};
