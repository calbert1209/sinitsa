import type { JSX } from "preact";
import { DiceIcon } from "../Icons";

type Props = {
	onShuffle?: () => void;
};

export const Header = ({ onShuffle }: Props): JSX.Element => (
	<div className="bases-list-group-header">
		{onShuffle ? (
			<button type="button" aria-label="Shuffle" onClick={onShuffle}>
				<DiceIcon />
				<span>Shuffle</span>
			</button>
		) : null}
	</div>
);
