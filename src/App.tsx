import type { Signal } from "@preact/signals";
import type { TFile } from "obsidian";
import type { JSX } from "preact";
import { Carousel } from "./components/Carousel";
import { Header } from "./components/Header";
import { ObfuscatedReading } from "./components/ObfuscatedReading";
import { ScoreControl } from "./components/ScoreControl";
import type { BaseItem, Item, ObfuscatedItem } from "./store";

type BaseAppProps<T extends BaseItem> = {
	itemsSignal: Signal<T[]>;
	onChangeScore: (i: number, file: TFile, d: number) => Promise<void>;
	onClickItem: (event: MouseEvent, filePath: string) => void;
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

const SampleViewApp = ({
	itemsSignal,
	onChangeScore,
	onClickItem,
	onShuffle,
}: SampleAppProps): JSX.Element => {
	return (
		<div className="bases-list-group">
			<Header onShuffle={onShuffle} />
			{itemsSignal.value.map((item, index) => (
				<div key={item.file.path} className="custom_view_card">
					<Carousel item={item} onClickItem={onClickItem} />
					<ScoreControl
						item={item}
						index={index}
						onChangeScore={onChangeScore}
					/>
				</div>
			))}
		</div>
	);
};

export const ObfuscatedViewApp = ({
	itemsSignal,
	onChangeScore,
	onClickItem,
	onShuffle,
}: ObfuscatedAppProps): JSX.Element => {
	return (
		<div className="bases-list-group">
			<Header onShuffle={onShuffle} />
			{itemsSignal.value.map((item, index) => (
				<div key={item.file.path} className="custom_view_card">
					<ObfuscatedReading item={item} onClickItem={onClickItem} />
					<ScoreControl
						item={item satisfies BaseItem}
						index={index}
						onChangeScore={onChangeScore}
					/>
				</div>
			))}
		</div>
	);
};

export const RandomViewApp = (props: RandomAppProps): JSX.Element => (
	<SampleViewApp {...props} />
);

export const StaticViewApp = (props: StaticAppProps): JSX.Element => (
	<SampleViewApp {...props} />
);
