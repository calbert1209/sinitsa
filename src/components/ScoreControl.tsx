import { TFile } from "obsidian";
import { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { BaseItem } from "../store";

export type ScoreControlProps = {
	item: BaseItem;
	index: number;
	onChangeScore: (i: number, file: TFile, d: number) => Promise<void>;
	min?: number;
	max?: number;
	smallStep?: number;
	largeStep?: number;
};

const PULSE_DURATION_MS = 400;

export const ScoreControl = ({
	item,
	index,
	onChangeScore,
	min = 0,
	max = 100,
	smallStep = 1,
	largeStep = 5,
}: ScoreControlProps): JSX.Element => {
	const prevScoreRef = useRef(item.score);
	const [isPulsing, setIsPulsing] = useState(false);

	useEffect(() => {
		if (prevScoreRef.current === item.score) {
			return;
		}
		prevScoreRef.current = item.score;
		setIsPulsing(true);
		const timer = setTimeout(() => {
			setIsPulsing(false);
		}, PULSE_DURATION_MS);
		return () => clearTimeout(timer);
	}, [item.score]);

	const safeSmallStep =
		Number.isFinite(smallStep) && smallStep > 0 ? smallStep : 1;
	const safeLargeStep =
		Number.isFinite(largeStep) && largeStep > 0 ? largeStep : 5;
	const range = max - min;
	const clampedScore =
		range <= 0 ? min : Math.min(max, Math.max(min, item.score));
	const ratio =
		range <= 0 ? 0 : Math.min(1, Math.max(0, (item.score - min) / range));
	const progressPercent = ratio * 100;

	const decreaseButtons = [
		{
			delta: -safeLargeStep,
			text: `−${safeLargeStep}`,
			label: `Decrease score by ${safeLargeStep}`,
		},
		{
			delta: -safeSmallStep,
			text: `−${safeSmallStep}`,
			label: `Decrease score by ${safeSmallStep}`,
		},
	];

	const increaseButtons = [
		{
			delta: safeSmallStep,
			text: `+${safeSmallStep}`,
			label: `Increase score by ${safeSmallStep}`,
		},
		{
			delta: safeLargeStep,
			text: `+${safeLargeStep}`,
			label: `Increase score by ${safeLargeStep}`,
		},
	];

	const renderButton = (
		btn: {
			delta: number;
			text: string;
			label: string;
		},
		btnIndex: number,
	): JSX.Element => (
		<button
			key={`${btn.text}-${btnIndex}`}
			type="button"
			className="sinitsa-score-button"
			aria-label={btn.label}
			title={btn.label}
			onClick={() => onChangeScore(index, item.file, btn.delta)}
		>
			{btn.text}
		</button>
	);

	return (
		<div className="sinitsa-score">
			{decreaseButtons.map(renderButton)}
			<div className="sinitsa-score-display">
				<div
					className={`sinitsa-score-value${isPulsing ? " is-pulsing" : ""}`}
					aria-valuetext={`${item.score} (${min} to ${max})`}
					title={`Score: ${item.score} (${min} to ${max})`}
				>
					{item.score}
				</div>
				<div
					className="sinitsa-score-bar"
					role="progressbar"
					aria-valuemin={min}
					aria-valuemax={max}
					aria-valuenow={clampedScore}
					aria-valuetext={`${clampedScore} of ${min} to ${max}`}
				>
					<div
						className="sinitsa-score-bar-fill"
						style={{ width: `${progressPercent}%` }}
					/>
				</div>
			</div>
			{increaseButtons.map(renderButton)}
		</div>
	);
};
