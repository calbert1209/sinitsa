import { Plugin } from "obsidian";
import { RandomSampleView, RandomSampleViewType } from "./RandomSampleView";
import { baseViewOptions, countSliderOption, obfuscatedViewOptions } from "./ViewOption";
import { StaticSampleView, StaticSampleViewType } from "./StaticSampleView";
import { RandomPartialView, RandomPartialViewType } from "./RandomPartialView";

export type SinitsaPluginSettings = {
	seed: number;
	seeds?: Record<string, number>;
};

const DEFAULT_SETTINGS: SinitsaPluginSettings = {
	seed: 1977,
};

export interface SettingsStore {
	settings: SinitsaPluginSettings;
	loadSettings(): Promise<void>;
	saveSettings(): Promise<void>;
}

export default class SinitsaPlugin extends Plugin implements SettingsStore {
	settings!: SinitsaPluginSettings;

	async onload() {
		await this.loadSettings();
		this.registerBasesView(RandomSampleViewType, {
			name: "Random Sample",
			icon: "lucide-dices",
			factory: (controller, parentEl) =>
				new RandomSampleView(controller, parentEl, this),
			options: () => [...baseViewOptions, countSliderOption],
		});
		this.registerBasesView(StaticSampleViewType, {
			name: "Static Sample",
			icon: "lucide-pin",
			factory: (controller, parentEl) =>
				new StaticSampleView(controller, parentEl, this),
			options: () => [...baseViewOptions],
		});
		this.registerBasesView(RandomPartialViewType, {
			name: "Partial Reading",
			icon: "lucide-puzzle",
			factory: (controller, parentEl) =>
				new RandomPartialView(controller, parentEl, this),
			options: () => [...obfuscatedViewOptions, countSliderOption],
		});
	}

	async loadSettings() {
		const storedSettings = (await this.loadData()) as
			| Partial<SinitsaPluginSettings>
			| null
			| undefined;
		this.settings = {
			...DEFAULT_SETTINGS,
			...storedSettings,
			...(storedSettings?.seeds
				? { seeds: { ...storedSettings.seeds } }
				: {}),
		};
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
