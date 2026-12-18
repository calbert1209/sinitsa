import type { Plugin } from "obsidian";
import { SinitsaEvent } from "./events";

function getActiveSinitsaContainer(plugin: Plugin): HTMLElement | null {
	const focusedContainer = document.activeElement?.closest<HTMLElement>(
		".sinitsa-view-container",
	);
	if (focusedContainer) {
		return focusedContainer;
	}

	const workspace = plugin.app?.workspace;
	const activeLeaf =
		workspace?.getMostRecentLeaf?.() ?? workspace?.activeLeaf ?? null;
	const leafContainer =
		activeLeaf?.view?.containerEl?.querySelector<HTMLElement>(
			".sinitsa-view-container",
		);
	if (leafContainer) {
		return leafContainer;
	}

	return document.querySelector<HTMLElement>(".sinitsa-view-container");
}

function getSlidesTarget(plugin: Plugin): HTMLElement | null {
	const focused = document.activeElement?.closest<HTMLElement>(
		"[data-sinitsa-slides]",
	);
	if (focused) {
		return focused;
	}

	const container = getActiveSinitsaContainer(plugin);
	return (
		container?.querySelector<HTMLElement>("[data-sinitsa-slides]") ?? null
	);
}

type SlideCommandSpec = {
	id: string;
	name: string;
	event: (typeof SinitsaEvent)[keyof typeof SinitsaEvent];
};

const SLIDE_COMMANDS: SlideCommandSpec[] = [
	{
		id: "next-hint",
		name: "Next hint",
		event: SinitsaEvent.nextHint,
	},
	{
		id: "prev-hint",
		name: "Previous hint",
		event: SinitsaEvent.prevHint,
	},
	{
		id: "toggle-answer",
		name: "Reveal answer",
		event: SinitsaEvent.toggleAnswer,
	},
];

/**
 * Registers Sinitsa's palette commands (shuffle, hint navigation, answer reveal).
 */
export function registerSinitsaCommands(plugin: Plugin): void {
	plugin.addCommand({
		id: "shuffle-current-view",
		name: "Shuffle current Sinitsa view",
		checkCallback: (checking: boolean) => {
			const container = getActiveSinitsaContainer(plugin);
			if (!container) {
				return false;
			}
			if (!checking) {
				container.dispatchEvent(new CustomEvent(SinitsaEvent.shuffle));
			}
			return true;
		},
	});

	for (const { id, name, event } of SLIDE_COMMANDS) {
		plugin.addCommand({
			id,
			name,
			checkCallback: (checking: boolean) => {
				const target = getSlidesTarget(plugin);
				if (!target) {
					return false;
				}
				if (!checking) {
					target.dispatchEvent(new CustomEvent(event));
				}
				return true;
			},
		});
	}
}
