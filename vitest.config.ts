import { readFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vitest/config";
import RequireSelectedTests from "./src/test/require-selected-tests.ts";

function getVersion(): string {
	const pkg = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf-8"));
	return pkg.version as string;
}

export default defineConfig({
	plugins: [react()],
	define: {
		__APP_VERSION__: JSON.stringify(getVersion()),
	},
	test: {
		allowOnly: false,
		passWithNoTests: false,
		environment: "jsdom",
		globals: true,
		setupFiles: ["./src/test/setup.ts"],
		include: ["src/**/*.{test,spec}.{ts,tsx}"],
		exclude: ["node_modules/**", "dist/**", "tests/e2e/**"],
		reporters: ["default", new RequireSelectedTests()],
		coverage: {
			provider: "v8",
			// AST-aware remapping is built into vitest v4+; no opt-in needed.
			reporter: ["text", "text-summary", "lcov"],
			include: ["src/models/**/*.ts", "src/viewmodels/**/*.ts", "src/lib/**/*.ts"],
			exclude: [
				// Test harness / fixtures — not production code.
				"src/test/**",
				"**/*.test.{ts,tsx}",
				// Pure UI view layers & entrypoints — covered by Playwright E2E.
				"src/components/**",
				"src/pages/**",
				"src/App.tsx",
				"src/main.tsx",
				"**/index.ts",
				// Ambient type declarations — no runtime behavior to cover.
				"src/**/*.d.ts",
				/*
				 * Pure type definitions for domain models. These contain no executable
				 * statements; coverage tooling would report 0/0 and skew aggregate
				 * percentages. Behavior that uses these types is covered via the
				 * model and viewmodel suites.
				 */
				"src/models/types.ts",
			],
			thresholds: {
				statements: 90,
				branches: 85,
				functions: 90,
				lines: 90,
			},
		},
	},
	resolve: {
		alias: { "@": path.resolve(import.meta.dirname, "./src") },
	},
});
