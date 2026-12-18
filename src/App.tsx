import type { Signal } from "@preact/signals";
import type { TFile } from "obsidian";
import type { JSX } from "preact";
import { Carousel } from "./components/Carousel";
import { Header } from "./components/Header";
import { ObfuscatedReading } from "./components/ObfuscatedReading";
import { ScoreControl } from "./components/ScoreControl";
import type { BaseItem, Item, ObfuscatedItem, ViewMeta } from "./store";
import type { CardSize } from "./ViewOption";

export type ScoreConfig = {
	min: number;
	max: number;
	smallStep: number;
	largeStep: number;
};

const DEFAULT_SCORE_CONFIG: ScoreConfig = {
	min: 0,
	max: 100,
	smallStep: 1,
	largeStep: 5,
};

type BaseAppProps<T extends BaseItem> = {
	itemsSignal: Signal<T[]>;
	metaSignal?: Signal<ViewMeta>;
	onChangeScore: (i: number, file: TFile, d: number) => Promise<void>;
	onClickItem: (event: MouseEvent, filePath: string) => void;
	scoreConfig?: ScoreConfig;
	cardSize?: CardSize;
};

type SampleAppProps = BaseAppProps<Item> & {
	onShuffle?: () => void;
};

type RandomAppProps = BaseAppProps<Item> & {
	onShuffle: () => void;
};

type StaticAppProps = BaseAppProps<Item>;

type ObfuscatedAppProps = BaseAppProps<ObfuscatedItem> & {
	onShuffle: () => void;
};

const EMPTY_STATE_MESSAGE = "No items match this base's filters.";

const SampleViewApp = ({
	itemsSignal,
	metaSignal,
	onChangeScore,
	onClickItem,
	onShuffle,
	scoreConfig = DEFAULT_SCORE_CONFIG,
	cardSize = "compact",
}: SampleAppProps): JSX.Element => {
	const items = itemsSignal.value;
	const shown = items.length;
	const total = metaSignal ? metaSignal.value.total : shown;
	const seed = metaSignal ? metaSignal.value.seed : 0;
	const activeScoreConfig = metaSignal?.value.scoreConfig ?? scoreConfig;
	const activeCardSize = metaSignal?.value.cardSize ?? cardSize;

	return (
		<div className="sinitsa-list">
			<Header onShuffle={onShuffle} shown={shown} total={total} />
			{total === 0 || items.length === 0 ? (
				<div className="sinitsa-empty-state">{EMPTY_STATE_MESSAGE}</div>
			) : (
				items.map((item, index) => (
					<div
						key={`${seed}:${item.file.path}`}
						className={`sinitsa-card sinitsa-card-fade is-${activeCardSize}`}
					>
						<Carousel item={item} onClickItem={onClickItem} />
						<ScoreControl
							item={item}
							index={index}
							onChangeScore={onChangeScore}
							min={activeScoreConfig.min}
							max={activeScoreConfig.max}
							smallStep={activeScoreConfig.smallStep}
							largeStep={activeScoreConfig.largeStep}
						/>
					</div>
				))
			)}
		</div>
	);
};

export const ObfuscatedViewApp = ({
	itemsSignal,
	metaSignal,
	onChangeScore,
	onClickItem,
	onShuffle,
	scoreConfig = DEFAULT_SCORE_CONFIG,
	cardSize = "compact",
}: ObfuscatedAppProps): JSX.Element => {
	const items = itemsSignal.value;
	const shown = items.length;
	const total = metaSignal ? metaSignal.value.total : shown;
	const seed = metaSignal ? metaSignal.value.seed : 0;
	const activeScoreConfig = metaSignal?.value.scoreConfig ?? scoreConfig;
	const activeCardSize = metaSignal?.value.cardSize ?? cardSize;

	return (
		<div className="sinitsa-list">
			<Header onShuffle={onShuffle} shown={shown} total={total} />
			{total === 0 || items.length === 0 ? (
				<div className="sinitsa-empty-state">{EMPTY_STATE_MESSAGE}</div>
			) : (
				items.map((item, index) => (
					<div
						key={`${seed}:${item.file.path}`}
						className={`sinitsa-card sinitsa-card-fade is-${activeCardSize}`}
					>
						<ObfuscatedReading
							item={item}
							onClickItem={onClickItem}
						/>
						<ScoreControl
							item={item satisfies BaseItem}
							index={index}
							onChangeScore={onChangeScore}
							min={activeScoreConfig.min}
							max={activeScoreConfig.max}
							smallStep={activeScoreConfig.smallStep}
							largeStep={activeScoreConfig.largeStep}
						/>
					</div>
				))
			)}
		</div>
	);
};

export const RandomViewApp = (props: RandomAppProps): JSX.Element => (
	<SampleViewApp {...props} />
);

export const StaticViewApp = (props: StaticAppProps): JSX.Element => (
	<SampleViewApp {...props} />
);
