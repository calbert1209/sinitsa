import { TFile } from "obsidian";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	ChevronsLeftIcon,
	ChevronsRightIcon,
} from "../Icons";
import { JSX } from "preact";
import { BaseItem } from "../store";

type ScoreControlProps = {
	item: BaseItem;
	index: number;
	onChangeScore: (i: number, file: TFile, d: number) => Promise<void>;
};

export const ScoreControl = ({
	item,
	index,
	onChangeScore,
}: ScoreControlProps): JSX.Element => {
	return (
		<div className="base-list-entry-footer">
			<button
				type="button"
				className="base-list-score-adjust-button"
				aria-label="Decrease score by 5"
				onClick={() => onChangeScore(index, item.file, -5)}
			>
				<ChevronsLeftIcon />
			</button>
			<button
				type="button"
				className="base-list-score-adjust-button"
				aria-label="Decrease score by 1"
				onClick={() => onChangeScore(index, item.file, -1)}
			>
				<ChevronLeftIcon />
			</button>
			<div className="base-list-entry-score">{item.score}</div>
			<button
				type="button"
				className="base-list-score-adjust-button"
				aria-label="Increase score by 1"
				onClick={() => onChangeScore(index, item.file, 1)}
			>
				<ChevronRightIcon />
			</button>
			<button
				type="button"
				className="base-list-score-adjust-button"
				aria-label="Increase score by 5"
				onClick={() => onChangeScore(index, item.file, 5)}
			>
				<ChevronsRightIcon />
			</button>
		</div>
	);
};
