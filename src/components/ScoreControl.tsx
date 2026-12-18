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

	const range = max - min;
	const ratio =
		range <= 0 ? 0 : Math.min(1, Math.max(0, (item.score - min) / range));
	const progressPercent = ratio * 100;

	const decreaseButtons = [
		{
			delta: -largeStep,
			text: `−${largeStep}`,
			label: `Decrease score by ${largeStep}`,
		},
		{
			delta: -smallStep,
			text: `−${smallStep}`,
			label: `Decrease score by ${smallStep}`,
		},
	];

	const increaseButtons = [
		{
			delta: smallStep,
			text: `+${smallStep}`,
			label: `Increase score by ${smallStep}`,
		},
		{
			delta: largeStep,
			text: `+${largeStep}`,
			label: `Increase score by ${largeStep}`,
		},
	];

	const renderButton = (btn: {
		delta: number;
		text: string;
		label: string;
	}): JSX.Element => (
		<button
			key={btn.delta}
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
				>
					{item.score}
				</div>
				<div className="sinitsa-score-bar" aria-hidden="true">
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
