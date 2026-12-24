import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
const base = process.env.BASE_URL ?? "http://127.0.0.1:5183";
try {
	// Vite emits the entry module and stylesheet as separate tags in production.
	const probe = await browser.newPage();
	const html = await (await probe.request.get(base)).text();
	await probe.close();
	if (html.includes('src="/assets/index-')) {
		const page = await browser.newPage();
		const attempts = new Map();
		await page.route(
			(url) =>
				/^\/assets\/(index-.*\.(js|css)|canopy-.*\.webp)$/.test(url.pathname),
			(route) => {
				const path = new URL(route.request().url()).pathname;
				const count = (attempts.get(path) ?? 0) + 1;
				attempts.set(path, count);
				return count === 1 ? route.abort("connectionreset") : route.continue();
			},
		);
		await page.goto(base);
		await page.waitForFunction(
			() => {
				const scene = document.querySelector(".panorama--canopy");
				return (
					scene?.querySelector("img")?.naturalWidth > 0 &&
					getComputedStyle(scene).position === "absolute"
				);
			},
			undefined,
			{ timeout: 5000 },
		);
		assert.deepEqual([...attempts.values()], [2, 2, 2]);
		assert.equal(
			await page.evaluate(
				() => performance.getEntriesByType("navigation")[0].type,
			),
			"navigate",
		);
		await page.close();
		console.log("Recovered interrupted startup downloads without reloading");
	}
	for (const width of [320, 390, 768, 1440]) {
		const page = await browser.newPage({
			viewport: { width, height: 800 },
			isMobile: width < 640,
		});
		page.setDefaultTimeout(7500);
		const errors = [];
		page.on("pageerror", (error) => errors.push(error.message));
		await page.goto(base);
		await page.locator(".panorama--canopy img").evaluate((img) => img.decode());
		await page.getByRole("link", { name: "Pour-over guide" }).click();
		await page.getByRole("button", { name: "Start 3:00" }).waitFor();
		await page.goto(base + "/home?grain=rain");
		await page.locator(".panorama--rain img").evaluate((img) => img.decode());
		assert.ok(
			await page.evaluate(
				() =>
					document.documentElement.scrollWidth <=
					document.documentElement.clientWidth,
			),
		);
		assert.deepEqual(errors, []);
		console.log("Startup and both illustrated backgrounds passed", width);
		await page.close();
	}
	for (const blocked of ["localStorage", "indexedDB", "script"]) {
		const page = await browser.newPage();
		if (blocked === "script") {
			await page.route(
				(url) =>
					url.pathname === "/src/main.tsx" ||
					/^\/assets\/index-.*\.js$/.test(url.pathname),
				(route) => route.abort(),
			);
		} else {
			await page.addInitScript((key) => {
				Object.defineProperty(window, key, {
					get() {
						throw new DOMException("Storage blocked", "SecurityError");
					},
				});
			}, blocked);
		}
		await page.goto(base);
		if (blocked === "localStorage") {
			await page
				.getByRole("button", { name: "Toggle theme" })
				.click({ timeout: 5000 });
			await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 3000 });
		} else {
			await page
				.getByRole("heading", {
					name:
						blocked === "script"
							? "Opening Coffyyy…"
							: "Local journal unavailable",
				})
				.waitFor({ timeout: 6500 });
			await page.getByText("Reload Coffyyy").waitFor({ timeout: 3000 });
		}
		console.log(`Startup with blocked ${blocked} passed`);
		await page.close();
	}
} finally {
	await browser.close();
}
