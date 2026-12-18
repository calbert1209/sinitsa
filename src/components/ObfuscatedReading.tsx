import { Keymap } from "obsidian";
import { JSX } from "preact";
import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import { SinitsaEvent } from "../events";
import { ExternalLinkIcon, EyeIcon, EyeOffIcon } from "../Icons";
import { ObfuscatedItem, SlideContent as SlideContentType } from "../store";
import { SlideContent } from "./SlideContent";

type ObfuscatedReadingProps = {
	item: ObfuscatedItem;
	onClickItem: (event: MouseEvent, filePath: string) => void;
};

export const ObfuscatedReading = ({
	item,
	onClickItem,
}: ObfuscatedReadingProps): JSX.Element => {
	const [revealed, setRevealed] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);

	const toggleAnswer = useCallback(() => {
		setRevealed((prev) => !prev);
	}, []);

	useEffect(() => {
		const el = rootRef.current;
		if (!el) return;
		const handleToggle = () => {
			toggleAnswer();
		};
		el.addEventListener(SinitsaEvent.toggleAnswer, handleToggle);
		return () => {
			el.removeEventListener(SinitsaEvent.toggleAnswer, handleToggle);
		};
	}, [toggleAnswer]);

	const readingSegments = useMemo(() => {
		if (!item.readings || item.readings.startsWith("app://")) {
			return null;
		}
		const readings = item.readings.split(",");
		while (readings.length <= item.index) {
			readings.push("-");
		}
		const revealedChar = item.answer?.[item.index] ?? "";
		readings[item.index] = revealedChar;
		return readings;
	}, [item.readings, item.index, item.answer]);

	const answerContent: SlideContentType = useMemo(() => {
		const answer = item.answer ?? "";
		return answer.startsWith("app://")
			? { kind: "image", src: answer, alt: "Item Image" }
			: { kind: "text", text: answer };
	}, [item.answer]);

	const handleBodyClick = (event: MouseEvent) => {
		if (Keymap.isModEvent(event)) {
			onClickItem(event, item.file.path);
			return;
		}
		toggleAnswer();
	};

	const handleBodyKeyDown = (event: KeyboardEvent) => {
		if (
			event.key === "Enter" ||
			event.key === " " ||
			event.key === "ArrowLeft" ||
			event.key === "ArrowRight"
		) {
			if (event.key === " ") {
				event.preventDefault();
			}
			toggleAnswer();
		}
	};

	const renderSlideBody = (): JSX.Element => {
		if (revealed) {
			return <SlideContent content={answerContent} />;
		}
		if (!item.readings) {
			return (
				<div className="sinitsa-slide-text sinitsa-reading-empty">
					No reading available
				</div>
			);
		}
		if (item.readings.startsWith("app://")) {
			return (
				<SlideContent
					content={{
						kind: "image",
						src: item.readings,
						alt: "Item Image",
					}}
				/>
			);
		}
		return (
			<div className="sinitsa-reading-chips">
				{readingSegments?.map((segment, i) => (
					<span
						key={i}
						className={`sinitsa-reading-chip${
							i === item.index ? " is-revealed" : ""
						}`}
					>
						{segment}
					</span>
				))}
			</div>
		);
	};

	return (
		<div className="sinitsa-card-body" data-sinitsa-slides ref={rootRef}>
			<div
				className="sinitsa-slide"
				role="button"
				tabIndex={0}
				onClick={handleBodyClick}
				onKeyDown={handleBodyKeyDown}
			>
				{renderSlideBody()}
			</div>
			<div className="sinitsa-reading-actions">
				<button
					type="button"
					className="sinitsa-reveal-button"
					aria-pressed={revealed}
					onClick={toggleAnswer}
				>
					{revealed ? <EyeOffIcon /> : <EyeIcon />}
					<span>{revealed ? "Hide answer" : "Show answer"}</span>
				</button>
				<button
					type="button"
					className="sinitsa-nav-button"
					aria-label="Open note"
					title="Open note"
					onClick={(event) => onClickItem(event, item.file.path)}
				>
					<ExternalLinkIcon />
				</button>
			</div>
		</div>
	);
};
