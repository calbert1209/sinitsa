import type { BasesViewRegistration, PluginManifest } from "obsidian";
import SinitsaPlugin from "./main";
import { RandomSampleView, RandomSampleViewType } from "./RandomSampleView";
import { StaticSampleView, StaticSampleViewType } from "./StaticSampleView";
import {
	RandomPartialView,
	RandomPartialViewType,
} from "./RandomPartialView";
import {
	baseViewOptions,
	countSliderOption,
	obfuscatedViewOptions,
} from "./ViewOption";
import { createMockApp, createMockController } from "../test/factories";

function createPlugin(): SinitsaPlugin {
	const { app } = createMockApp();
	const manifest = {
		id: "calbert-sinitsa",
		name: "Sinitsa",
		version: "1.0.0",
		minAppVersion: "1.10.0",
		description: "Sinitsa plugin",
		isDesktopOnly: false,
	} as PluginManifest;

	return new SinitsaPlugin(app, manifest);
}

describe("SinitsaPlugin", () => {
	describe("loadSettings", () => {
		it("uses DEFAULT_SETTINGS (seed: 1977) when loadData returns undefined", async () => {
			const plugin = createPlugin();
			vi.spyOn(plugin, "loadData").mockResolvedValueOnce(undefined);

			await plugin.loadSettings();

			expect(plugin.settings).toEqual({ seed: 1977 });
		});

		it("uses DEFAULT_SETTINGS (seed: 1977) when loadData returns null", async () => {
			const plugin = createPlugin();
			vi.spyOn(plugin, "loadData").mockResolvedValueOnce(null);

			await plugin.loadSettings();

			expect(plugin.settings).toEqual({ seed: 1977 });
		});

		it("merges stored settings over DEFAULT_SETTINGS when seed is overridden", async () => {
			const plugin = createPlugin();
			vi.spyOn(plugin, "loadData").mockResolvedValueOnce({ seed: 4242 });

			await plugin.loadSettings();

			expect(plugin.settings).toEqual({ seed: 4242 });
		});

		it("preserves stored seeds map alongside DEFAULT_SETTINGS and overridden seed", async () => {
			const plugin = createPlugin();
			const storedSeeds = {
				"random-sample-view": 1111,
				"random-partial-view": 2222,
			};
			vi.spyOn(plugin, "loadData").mockResolvedValueOnce({
				seeds: storedSeeds,
			});

			await plugin.loadSettings();

			expect(plugin.settings).toEqual({
				seed: 1977,
				seeds: {
					"random-sample-view": 1111,
					"random-partial-view": 2222,
				},
			});
			expect(plugin.settings.seeds).not.toBe(storedSeeds);
		});

		it("preserves both overridden seed and stored seeds map", async () => {
			const plugin = createPlugin();
			vi.spyOn(plugin, "loadData").mockResolvedValueOnce({
				seed: 4242,
				seeds: { "random-partial-view": 9001 },
			});

			await plugin.loadSettings();

			expect(plugin.settings).toEqual({
				seed: 4242,
				seeds: { "random-partial-view": 9001 },
			});
		});
	});

	describe("saveSettings", () => {
		it("calls saveData with this.settings", async () => {
			const plugin = createPlugin();
			plugin.settings = { seed: 9876 };
			const saveDataSpy = vi.spyOn(plugin, "saveData");

			await plugin.saveSettings();

			expect(saveDataSpy).toHaveBeenCalledTimes(1);
			expect(saveDataSpy).toHaveBeenCalledWith({ seed: 9876 });
		});

		it("persists seeds map when present in this.settings", async () => {
			const plugin = createPlugin();
			plugin.settings = {
				seed: 1977,
				seeds: {
					"random-sample-view": 333,
					"random-partial-view": 444,
				},
			};
			const saveDataSpy = vi.spyOn(plugin, "saveData");

			await plugin.saveSettings();

			expect(saveDataSpy).toHaveBeenCalledTimes(1);
			expect(saveDataSpy).toHaveBeenCalledWith({
				seed: 1977,
				seeds: {
					"random-sample-view": 333,
					"random-partial-view": 444,
				},
			});
		});
	});

	describe("onload", () => {
		it("awaits loadSettings before registering all three Bases views", async () => {
			const plugin = createPlugin();
			let resolveLoadData!: (value: unknown) => void;
			const pendingLoadData = new Promise<unknown>((resolve) => {
				resolveLoadData = resolve;
			});
			vi.spyOn(plugin, "loadData").mockReturnValueOnce(pendingLoadData);
			const registerSpy = vi.spyOn(plugin, "registerBasesView");

			const onloadPromise = plugin.onload();
			await Promise.resolve();

			expect(registerSpy).not.toHaveBeenCalled();

			resolveLoadData({ seed: 1234 });
			await onloadPromise;

			expect(plugin.settings).toEqual({ seed: 1234 });
			expect(registerSpy).toHaveBeenCalledTimes(3);
		});

		it("registers random-sample-view, static-sample-view, and random-partial-view with expected metadata, options, and factories", async () => {
			const plugin = createPlugin();
			vi.spyOn(plugin, "loadData").mockResolvedValueOnce({ seed: 555 });
			const registerSpy = vi.spyOn(plugin, "registerBasesView");

			await plugin.onload();

			expect(registerSpy).toHaveBeenCalledTimes(3);

			const calls = registerSpy.mock.calls as [
				string,
				BasesViewRegistration,
			][];

			const [randomId, randomReg] = calls[0];
			expect(randomId).toBe(RandomSampleViewType);
			expect(randomId).toBe("random-sample-view");
			expect(randomReg.name).toBe("Random Sample");
			expect(randomReg.icon).toBe("lucide-dices");
			expect(randomReg.options?.()).toEqual([
				...baseViewOptions,
				countSliderOption,
			]);

			const [staticId, staticReg] = calls[1];
			expect(staticId).toBe(StaticSampleViewType);
			expect(staticId).toBe("static-sample-view");
			expect(staticReg.name).toBe("Static Sample");
			expect(staticReg.icon).toBe("lucide-pin");
			expect(staticReg.options?.()).toEqual([...baseViewOptions]);

			const [partialId, partialReg] = calls[2];
			expect(partialId).toBe(RandomPartialViewType);
			expect(partialId).toBe("random-partial-view");
			expect(partialReg.name).toBe("Partial Reading");
			expect(partialReg.icon).toBe("lucide-puzzle");
			expect(partialReg.options?.()).toEqual([
				...obfuscatedViewOptions,
				countSliderOption,
			]);

			const controller = createMockController();

			const randomParentEl = document.createElement("div");
			const randomView = randomReg.factory(controller, randomParentEl);
			expect(randomView).toBeInstanceOf(RandomSampleView);

			const staticParentEl = document.createElement("div");
			const staticView = staticReg.factory(controller, staticParentEl);
			expect(staticView).toBeInstanceOf(StaticSampleView);

			const partialParentEl = document.createElement("div");
			const partialView = partialReg.factory(controller, partialParentEl);
			expect(partialView).toBeInstanceOf(RandomPartialView);
		});
	});
});
