import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			obsidian: path.resolve(__dirname, "test/mocks/obsidian.ts"),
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
