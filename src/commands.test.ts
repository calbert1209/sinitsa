import type { Command, Plugin, PluginManifest } from "obsidian";
import { Plugin as MockPlugin } from "obsidian";
import { registerSinitsaCommands } from "./commands";
import { SinitsaEvent } from "./events";
import { createMockApp } from "../test/factories";

class TestPlugin extends MockPlugin {}

function setupPlugin(): {
	plugin: Plugin;
	commands: Map<string, Command>;
	workspace: Record<string, unknown>;
} {
	const { app } = createMockApp();
	const plugin = new TestPlugin(app, {} as PluginManifest);
	const commands = new Map<string, Command>();

	vi.spyOn(plugin, "addCommand").mockImplementation((command: Command) => {
		commands.set(command.id, command);
		return command;
	});

	registerSinitsaCommands(plugin);

	return {
		plugin,
		commands,
		workspace: app.workspace as unknown as Record<string, unknown>,
	};
}

describe("registerSinitsaCommands", () => {
	afterEach(() => {
		document.body.innerHTML = "";
	});

	it("registers all 4 Sinitsa commands with expected IDs and names", () => {
		const { commands } = setupPlugin();

		expect(Array.from(commands.keys())).toEqual([
			"shuffle-current-view",
			"next-hint",
			"prev-hint",
			"toggle-answer",
		]);
		expect(commands.get("shuffle-current-view")?.name).toBe(
			"Shuffle current Sinitsa view",
		);
		expect(commands.get("next-hint")?.name).toBe("Next hint");
		expect(commands.get("prev-hint")?.name).toBe("Previous hint");
		expect(commands.get("toggle-answer")?.name).toBe("Reveal answer");
	});

	it("returns false from checkCallback(true) when no Sinitsa view is active", () => {
		const { commands } = setupPlugin();

		for (const command of commands.values()) {
			expect(command.checkCallback?.(true)).toBe(false);
		}
	});

	it("returns false for slide commands when container exists without [data-sinitsa-slides]", () => {
		const { commands } = setupPlugin();
		const container = document.createElement("div");
		container.className = "sinitsa-view-container";
		document.body.appendChild(container);

		expect(commands.get("shuffle-current-view")?.checkCallback?.(true)).toBe(
			true,
		);
		expect(commands.get("next-hint")?.checkCallback?.(true)).toBe(false);
		expect(commands.get("prev-hint")?.checkCallback?.(true)).toBe(false);
		expect(commands.get("toggle-answer")?.checkCallback?.(true)).toBe(false);
	});

	it("dispatches SinitsaEvent.shuffle on the active leaf's .sinitsa-view-container when checkCallback(false) runs", () => {
		const { commands, workspace } = setupPlugin();

		const firstContainer = document.createElement("div");
		firstContainer.className = "sinitsa-view-container";
		document.body.appendChild(firstContainer);

		const leafRoot = document.createElement("div");
		const activeContainer = document.createElement("div");
		activeContainer.className = "sinitsa-view-container";
		leafRoot.appendChild(activeContainer);
		document.body.appendChild(leafRoot);

		workspace.getMostRecentLeaf = vi.fn(() => ({
			view: { containerEl: leafRoot },
		}));

		const firstListener = vi.fn();
		const activeListener = vi.fn();
		firstContainer.addEventListener(SinitsaEvent.shuffle, firstListener);
		activeContainer.addEventListener(SinitsaEvent.shuffle, activeListener);

		const cmd = commands.get("shuffle-current-view");
		expect(cmd?.checkCallback?.(true)).toBe(true);
		expect(activeListener).not.toHaveBeenCalled();

		expect(cmd?.checkCallback?.(false)).toBe(true);
		expect(activeListener).toHaveBeenCalledTimes(1);
		expect(firstListener).not.toHaveBeenCalled();
	});

	it("falls back to the first [data-sinitsa-slides] in the active container when no card has focus", () => {
		const { commands } = setupPlugin();

		const container = document.createElement("div");
		container.className = "sinitsa-view-container";
		const firstSlides = document.createElement("div");
		firstSlides.setAttribute("data-sinitsa-slides", "");
		const secondSlides = document.createElement("div");
		secondSlides.setAttribute("data-sinitsa-slides", "");
		container.appendChild(firstSlides);
		container.appendChild(secondSlides);
		document.body.appendChild(container);

		const nextListener = vi.fn();
		const prevListener = vi.fn();
		const toggleListener = vi.fn();
		const secondListener = vi.fn();

		firstSlides.addEventListener(SinitsaEvent.nextHint, nextListener);
		firstSlides.addEventListener(SinitsaEvent.prevHint, prevListener);
		firstSlides.addEventListener(SinitsaEvent.toggleAnswer, toggleListener);
		secondSlides.addEventListener(SinitsaEvent.nextHint, secondListener);

		expect(commands.get("next-hint")?.checkCallback?.(false)).toBe(true);
		expect(commands.get("prev-hint")?.checkCallback?.(false)).toBe(true);
		expect(commands.get("toggle-answer")?.checkCallback?.(false)).toBe(true);

		expect(nextListener).toHaveBeenCalledTimes(1);
		expect(prevListener).toHaveBeenCalledTimes(1);
		expect(toggleListener).toHaveBeenCalledTimes(1);
		expect(secondListener).not.toHaveBeenCalled();
	});

	it("dispatches slide commands on the focused card's [data-sinitsa-slides]", () => {
		const { commands } = setupPlugin();

		const container = document.createElement("div");
		container.className = "sinitsa-view-container";
		const firstSlides = document.createElement("div");
		firstSlides.setAttribute("data-sinitsa-slides", "");
		const focusedSlides = document.createElement("div");
		focusedSlides.setAttribute("data-sinitsa-slides", "");
		focusedSlides.tabIndex = 0;
		const innerButton = document.createElement("button");
		focusedSlides.appendChild(innerButton);

		container.appendChild(firstSlides);
		container.appendChild(focusedSlides);
		document.body.appendChild(container);

		innerButton.focus();

		const firstListener = vi.fn();
		const focusedNextListener = vi.fn();
		const focusedPrevListener = vi.fn();
		const focusedToggleListener = vi.fn();

		firstSlides.addEventListener(SinitsaEvent.nextHint, firstListener);
		focusedSlides.addEventListener(
			SinitsaEvent.nextHint,
			focusedNextListener,
		);
		focusedSlides.addEventListener(
			SinitsaEvent.prevHint,
			focusedPrevListener,
		);
		focusedSlides.addEventListener(
			SinitsaEvent.toggleAnswer,
			focusedToggleListener,
		);

		expect(commands.get("next-hint")?.checkCallback?.(false)).toBe(true);
		expect(commands.get("prev-hint")?.checkCallback?.(false)).toBe(true);
		expect(commands.get("toggle-answer")?.checkCallback?.(false)).toBe(true);

		expect(focusedNextListener).toHaveBeenCalledTimes(1);
		expect(focusedPrevListener).toHaveBeenCalledTimes(1);
		expect(focusedToggleListener).toHaveBeenCalledTimes(1);
		expect(firstListener).not.toHaveBeenCalled();
	});
});
