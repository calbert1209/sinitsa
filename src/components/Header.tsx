import type { JSX } from "preact";
import { DiceIcon } from "../Icons";

type Props = {
	onShuffle?: () => void;
	shown: number;
	total: number;
};

export const Header = ({
	onShuffle,
	shown,
	total,
}: Props): JSX.Element | null => {
	if (!onShuffle) {
		return null;
	}

	const isDisabled = total === 0 || shown >= total;
	const disabledReason =
		total === 0
			? "No items to shuffle"
			: shown >= total
				? "All items shown"
				: undefined;

	return (
		<div className="sinitsa-header">
			<span className="sinitsa-sample-context">
				Showing {shown} of {total}
			</span>
			<button
				type="button"
				className="sinitsa-shuffle-button"
				disabled={isDisabled}
				title={disabledReason}
				aria-label={disabledReason ?? "Shuffle"}
				onClick={onShuffle}
			>
				<DiceIcon />
				<span>Shuffle</span>
			</button>
		</div>
	);
};
