import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "theme-dotty",
		compatibilityDate: "2026-03-08",
		entrypoint: "worker.js",
		workersDev: false,
		previewUrls: false,
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: ["/api/live"],
		},
		domains: ["dotty.hexly.ai"],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
