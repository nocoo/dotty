import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const pkg = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf-8")) as {
	version: string;
};

describe("static /live.json and /api/live health contract", () => {
	test("public/_headers configures required headers for /live.json", () => {
		const headers = readFileSync(path.join(repoRoot, "public/_headers"), "utf-8");
		const liveBlock = headers.match(/^\/live\.json\n((?:[ \t]+.+\n?)*)/m);
		expect(liveBlock).not.toBeNull();
		const block = liveBlock?.[1] ?? "";
		expect(block).toContain("Content-Type: application/json; charset=utf-8");
		expect(block).toContain("Cache-Control: no-store");
		expect(block).toContain("X-Robots-Tag: noindex");
	});

	test("cloudflare.config.ts routes /live.json directly to static assets while keeping /api/live", async () => {
		const mod = (await import(path.join(repoRoot, "cloudflare.config.ts"))) as {
			default: {
				worker: {
					assets?: {
						notFoundHandling?: string;
						runWorkerFirst?: boolean | string[];
					};
				};
			};
		};
		const assets = mod.default.worker.assets;
		expect(assets?.notFoundHandling).toBe("single-page-application");
		expect(Array.isArray(assets?.runWorkerFirst)).toBe(true);
		const rules = assets?.runWorkerFirst as string[];
		expect(rules).toContain("/api/live");
		expect(rules).not.toContain("/live.json");
		expect(rules).not.toContain("/*");
	});

	test("worker.js continues serving /api/live with JSON and no-store", async () => {
		const workerMod = (await import(path.join(repoRoot, "worker.js"))) as {
			default: {
				fetch(
					request: Request,
					env: { ASSETS: { fetch(input: Request | URL): Promise<Response> } },
				): Promise<Response>;
			};
		};
		const expectedBody = JSON.stringify({ status: "ok", version: pkg.version });
		let seenPath = "";
		const res = await workerMod.default.fetch(new Request("https://dotty.hexly.ai/api/live"), {
			ASSETS: {
				async fetch(input) {
					seenPath = input instanceof URL ? input.pathname : new URL(input.url).pathname;
					return new Response(expectedBody, { status: 200 });
				},
			},
		});
		expect(seenPath).toBe("/api/live.json");
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
		expect(res.headers.get("cache-control")).toBe("no-store");
		expect(await res.text()).toBe(expectedBody);

		const passRes = await workerMod.default.fetch(new Request("https://dotty.hexly.ai/"), {
			ASSETS: {
				async fetch(input) {
					seenPath = input instanceof URL ? input.pathname : new URL(input.url).pathname;
					return new Response("ok", { status: 200 });
				},
			},
		});
		expect(seenPath).toBe("/");
		expect(passRes.status).toBe(200);
	});
});
