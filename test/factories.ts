import { vi } from "vitest";
import type {
	App,
	BasesEntry,
	BasesEntryGroup,
	BasesPropertyId,
	BasesQueryResult,
	BasesViewConfig,
	QueryController,
	TFile,
	Value,
} from "obsidian";
import type { SettingsStore } from "../src/main";

export function createMockFile(path: string): TFile {
	const parts = path.split("/");
	const name = parts[parts.length - 1] ?? path;
	const dotIdx = name.lastIndexOf(".");
	const basename = dotIdx > 0 ? name.slice(0, dotIdx) : name;
	const extension = dotIdx > 0 ? name.slice(dotIdx + 1) : "";

	return {
		path,
		name,
		basename,
		extension,
	} as unknown as TFile;
}

export type MockAppContext = {
	app: App;
	frontmatterByPath: Map<string, Record<string, unknown>>;
	vaultFiles: Map<string, TFile>;
	openLinkText: ReturnType<typeof vi.fn>;
	processFrontMatter: ReturnType<typeof vi.fn>;
	getFileCache: ReturnType<typeof vi.fn>;
	getFileByPath: ReturnType<typeof vi.fn>;
	getResourcePath: ReturnType<typeof vi.fn>;
};

export function createMockApp(options?: {
	frontmatter?: Record<string, Record<string, unknown>>;
	vaultFiles?: Record<string, TFile>;
}): MockAppContext {
	const frontmatterByPath = new Map<string, Record<string, unknown>>(
		Object.entries(options?.frontmatter ?? {}),
	);
	const vaultFiles = new Map<string, TFile>(
		Object.entries(options?.vaultFiles ?? {}),
	);

	const getFileByPath = vi.fn((path: string) => vaultFiles.get(path) ?? null);
	const getResourcePath = vi.fn(
		(file: TFile) => `app://local/${file.path}`,
	);
	const processFrontMatter = vi.fn(
		async (file: TFile, fn: (fm: Record<string, unknown>) => void) => {
			const fm = frontmatterByPath.get(file.path) ?? {};
			fn(fm);
			frontmatterByPath.set(file.path, fm);
		},
	);
	const getFileCache = vi.fn((file: TFile) =>
		frontmatterByPath.has(file.path)
			? { frontmatter: frontmatterByPath.get(file.path) }
			: null,
	);
	const openLinkText = vi.fn();

	const app = {
		vault: {
			getFileByPath,
			getResourcePath,
		},
		fileManager: {
			processFrontMatter,
		},
		metadataCache: {
			getFileCache,
		},
		workspace: {
			openLinkText,
		},
		renderContext: {},
	} as unknown as App;

	return {
		app,
		frontmatterByPath,
		vaultFiles,
		openLinkText,
		processFrontMatter,
		getFileCache,
		getFileByPath,
		getResourcePath,
	};
}

export function createMockNullValue(): Value {
	return {
		toString: () => "null",
		isTruthy: () => false,
	} as unknown as Value;
}

export function createMockEntry(
	file: TFile,
	values: Record<string, unknown> = {},
): BasesEntry {
	return {
		file,
		getValue: vi.fn((propId: BasesPropertyId) => {
			const val = values[propId as string];
			if (val === undefined || val === null) {
				return null;
			}
			return {
				toString: () => String(val),
			};
		}),
	} as unknown as BasesEntry;
}

export function createMockConfig(
	values: Record<string, unknown> = {},
): BasesViewConfig {
	const store: Record<string, unknown> = { ...values };
	return {
		get: vi.fn((key: string) => store[key]),
		set: vi.fn((key: string, value: unknown) => {
			store[key] = value;
		}),
		getDisplayName: vi.fn((propertyId: BasesPropertyId) => propertyId),
	} as unknown as BasesViewConfig;
}

export function createMockQueryResult(
	groups: BasesEntry[][],
): BasesQueryResult {
	const groupedData: BasesEntryGroup[] = groups.map(
		(entries) => ({ entries }) as unknown as BasesEntryGroup,
	);
	return {
		data: groups.flat(),
		groupedData,
	} as unknown as BasesQueryResult;
}

export function createMockController(): QueryController {
	return {} as unknown as QueryController;
}

export function createMockSettingsStore(seed = 1977): SettingsStore {
	return {
		settings: { seed },
		loadSettings: vi.fn(async () => {}),
		saveSettings: vi.fn(async () => {}),
	};
}
