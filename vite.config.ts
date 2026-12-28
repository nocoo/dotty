import { readFileSync } from "node:fs";
import path from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type PluginOption } from "vite";

function getVersion(): string {
	const pkg = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf-8"));
	return pkg.version as string;
}

/** Dev middleware and production static GET /live.json (with /api/live 301 redirect) */
function staticLivePlugin(): PluginOption {
	const body = JSON.stringify({ status: "ok", version: getVersion() });
	return {
		name: "static-live",
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
				if (pathname === "/api/live") {
					res.statusCode = 301;
					res.setHeader("Location", "/live.json");
					res.end();
					return;
				}
				if (pathname !== "/live.json") return next();
				res.setHeader("Content-Type", "application/json; charset=utf-8");
				res.setHeader("Cache-Control", "no-store");
				res.setHeader("X-Robots-Tag", "noindex");
				res.end(req.method === "HEAD" ? undefined : body);
			});
		},
		generateBundle() {
			if (this.environment.name !== "client") return;
			this.emitFile({ type: "asset", fileName: "live.json", source: body });
		},
	};
}

// https://vitejs.dev/config/
export default defineConfig(() => ({
	define: {
		__APP_VERSION__: JSON.stringify(getVersion()),
	},
	server: {
		host: "::",
		port: 7002,
		allowedHosts: ["dotty.dev.hexly.ai"],
		hmr: {
			overlay: false,
		},
	},
	plugins: [tailwindcss(), react(), staticLivePlugin(), cloudflare()],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
		dedupe: ["react", "react-dom", "react/jsx-runtime", "@radix-ui/react-tooltip"],
	},
}));
