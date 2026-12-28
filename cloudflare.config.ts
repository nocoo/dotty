import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "theme-dotty",
		compatibilityDate: "2026-03-08",
		workersDev: false,
		previewUrls: false,
		assets: {
			notFoundHandling: "single-page-application",
		},
		domains: ["dotty.hexly.ai"],
	},
});
