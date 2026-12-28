import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const pkg = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf-8")) as {
	version: string;
};

test.describe("Dotty SPA smoke", () => {
	test("emits static /live.json, _headers, and /api/live 301 _redirects without legacy static /api/live", () => {
		const assetsDir = path.join(repoRoot, ".cloudflare/output/v1/workers/default/assets");
		const rawLive = readFileSync(path.join(assetsDir, "live.json"), "utf-8");
		expect(Buffer.byteLength(rawLive, "utf-8")).toBeLessThanOrEqual(4096);
		expect(rawLive).toBe(JSON.stringify({ status: "ok", version: pkg.version }));
		expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(existsSync(path.join(assetsDir, "api/live"))).toBe(false);
		expect(existsSync(path.join(assetsDir, "api/live.json"))).toBe(false);

		const headers = readFileSync(path.join(assetsDir, "_headers"), "utf-8");
		const liveBlock = headers.match(/^\/live\.json\n((?:[ \t]+.+\n?)*)/m);
		expect(liveBlock).not.toBeNull();
		const block = liveBlock?.[1] ?? "";
		expect(block).toContain("Content-Type: application/json; charset=utf-8");
		expect(block).toContain("Cache-Control: no-store");
		expect(block).toContain("X-Robots-Tag: noindex");

		const redirects = readFileSync(path.join(assetsDir, "_redirects"), "utf-8");
		expect(redirects).toMatch(/^\/api\/live\s+\/live\.json\s+301$/m);
	});

	test("renders dashboard and live metadata without runtime errors", async ({ page }) => {
		const pageErrors: string[] = [];
		const consoleErrors: string[] = [];

		page.on("pageerror", (error) => {
			pageErrors.push(error.message);
		});
		page.on("console", (msg) => {
			if (msg.type() === "error") {
				consoleErrors.push(msg.text());
			}
		});

		await page.goto("/");

		await expect(page).toHaveTitle("Dotty");
		await expect(page.locator("aside")).toContainText("dotty.");
		await expect(page.locator("main#main-content")).toBeVisible();
		await expect(page.locator("header nav")).toContainText("Dashboard");

		const staticLiveRes = await page.request.get("/live.json", { maxRedirects: 0 });
		expect(staticLiveRes.status()).toBe(200);
		expect(staticLiveRes.headers()["content-type"]).toBe("application/json; charset=utf-8");
		expect(staticLiveRes.headers()["cache-control"]).toContain("no-store");
		expect(staticLiveRes.headers()["x-robots-tag"]).toContain("noindex");
		const staticLiveJson = (await staticLiveRes.json()) as { status: string; version: string };
		expect(staticLiveJson).toEqual({ status: "ok", version: pkg.version });

		const legacyRes = await page.request.get("/api/live", { maxRedirects: 0 });
		expect(legacyRes.status()).toBe(301);
		expect(legacyRes.headers().location).toMatch(/\/live\.json$/);

		expect(pageErrors).toEqual([]);
		expect(consoleErrors).toEqual([]);
	});

	test("navigates across routes and toggles interactive controls", async ({ page }) => {
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => {
			pageErrors.push(error.message);
		});

		await page.goto("/");

		await page.locator("aside nav").getByRole("button", { name: "Components" }).click();
		await expect(page).toHaveURL(/\/components$/);
		await expect(page.locator("header nav")).toContainText("Components");

		await page.locator("aside nav").getByRole("button", { name: "Settings" }).click();
		await expect(page).toHaveURL(/\/settings$/);
		await expect(page.locator("header nav")).toContainText("Settings");

		await page.getByRole("button", { name: "Collapse sidebar" }).click();
		await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
		await page.getByRole("button", { name: "Expand sidebar" }).click();
		await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();

		const themeButton = page.getByRole("button", { name: /Toggle theme/i });
		await themeButton.click();
		await expect(page.locator("html")).toHaveClass(/light/);
		await themeButton.click();
		await expect(page.locator("html")).toHaveClass(/dark/);

		await page
			.locator("aside")
			.getByRole("button", { name: /Search/i })
			.click();
		const searchInput = page.getByPlaceholder("Search pages...");
		await expect(searchInput).toBeVisible();
		await searchInput.fill("Accounts");
		await page.getByRole("option", { name: "Accounts" }).click();
		await expect(page).toHaveURL(/\/accounts$/);
		await expect(page.locator("header nav")).toContainText("Accounts");

		expect(pageErrors).toEqual([]);
	});
});
