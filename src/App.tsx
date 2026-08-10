import type { TFile } from "obsidian";
import { BaseItem, obfuscatedItemsSignal, randomItemsSignal, staticItemsSignal } from "./store";
import { Carousel } from "./components/Carousel";
import { ScoreControl } from "./components/ScoreControl";
import { Header } from "./components/Header";
import { ObfuscatedReading } from "./components/ObfuscatedReading";

type AppProps = {
	onChangeScore: (i: number, file: TFile, d: number) => Promise<void>;
	onClickItem: (event: MouseEvent, filePath: string) => void;
	onShuffle: () => void;
};

export const ObfuscatedViewApp = ({
	onChangeScore,
	onClickItem,
	onShuffle,
}: AppProps) => {
	return (
		<div className="bases-list-group">
			<Header onShuffle={onShuffle} />
			{obfuscatedItemsSignal.value.map((item, index) => (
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

export const RandomViewApp = ({ onChangeScore, onClickItem, onShuffle }: AppProps) => {
	return (
		<div className="bases-list-group">
			<Header onShuffle={onShuffle} />
			{randomItemsSignal.value.map((item, index) => (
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

export const StaticViewApp = ({ onChangeScore, onClickItem,  }: Pick<AppProps, 'onChangeScore' | 'onClickItem'>) => {
	return (
		<div className="bases-list-group">
			<Header />
			{staticItemsSignal.value.map((item, index) => (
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
