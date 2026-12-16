import { vi } from "vitest";

export class TFile {
	path: string;
	name: string;
	basename: string;
	extension: string;

	constructor(path = "note.md") {
		this.path = path;
		const parts = path.split("/");
		this.name = parts[parts.length - 1] ?? path;
		const dotIdx = this.name.lastIndexOf(".");
		this.basename = dotIdx > 0 ? this.name.slice(0, dotIdx) : this.name;
		this.extension = dotIdx > 0 ? this.name.slice(dotIdx + 1) : "";
	}
}

export class QueryController {}

export abstract class BasesView {
	abstract type: string;
	app: unknown;
	config: unknown;
	data: unknown;
	allProperties: unknown[] = [];

	constructor(_controller: QueryController) {}

	onunload(): void {}
}

export abstract class Plugin {
	app: unknown;
	manifest: unknown;

	constructor(app: unknown, manifest: unknown) {
		this.app = app;
		this.manifest = manifest;
	}

	loadData = vi.fn<() => Promise<unknown>>(async () => ({}));
	saveData = vi.fn<(data: unknown) => Promise<void>>(async () => {});
	registerBasesView = vi.fn();
}

export const Keymap = {
	isModEvent: vi.fn(
		(event?: MouseEvent | KeyboardEvent) =>
			Boolean(event && (event.metaKey || event.ctrlKey)),
	),
};
