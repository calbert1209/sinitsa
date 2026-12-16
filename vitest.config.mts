import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			obsidian: fileURLToPath(
				new URL("./test/mocks/obsidian.ts", import.meta.url),
			),
		},
	},
	test: {
		globals: true,
		environment: "happy-dom",
		setupFiles: ["./test/setup.ts"],
		include: ["**/*.test.ts", "**/*.test.tsx"],
		exclude: ["node_modules", "dist"],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			exclude: [
				"node_modules/",
				"dist/",
				"scripts/",
				"test/",
				"**/*.test.ts",
				"**/*.test.tsx",
				"**/*.config.*",
			],
		},
	},
});
