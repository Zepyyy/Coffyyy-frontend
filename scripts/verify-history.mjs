// Run against a local Vite server. Seeds a disposable Chromium context.
// History draws only the rows near the screen; nothing else may change.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const BREWS = Number(process.env.BREWS ?? 1200);
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});
try {
	const page = await browser.newPage({
		viewport: { width: 1000, height: 800 },
		reducedMotion: "reduce",
	});
	page.setDefaultTimeout(15_000);
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto(`${base}/recipes`);
	await page.evaluate(async (count) => {
		const { db } = await import("/src/db/db.ts");
		const list = { origin: [], process: [], variety: [], flavors: [] };
		await db.Beans.bulkPut(
			Array.from({ length: 4 }, (_, i) => ({
				...list,
				id: 101 + i,
				localId: `bean-${i}`,
				name: `Bean ${i}`,
				status: "New",
			})),
		);
		await db.Machines.put({
			id: 201,
			localId: "brewer",
			name: "Linea",
			method: "espresso",
		});
		await db.Brews.bulkPut(
			Array.from({ length: count }, (_, i) => ({
				id: i + 1,
				localId: `brew-${i}`,
				beanId: 101 + Math.floor((i * 4) / count),
				machineId: 201,
				method: "espresso",
				beanWeight: 18,
				brewWeight: 36,
				grindSize: 8,
				// The first chapter's best shot is its oldest: far below the cut.
				overallRating: i === 0 ? 5 : 4,
				notes: i === count - 1 ? "the very last one" : "",
				date: new Date(Date.UTC(2026, 11, 20) - i * 6 * 3600_000),
			})),
		);
		// Bean 0 is newest, so it opens the page.
		await db.Brews.update(count / 4, { overallRating: 5 });
		await db.Brews.update(1, { overallRating: 4 });
	}, BREWS);

	const rows = page.locator("main article, article.group");
	const open = () => page.getByRole("link", { name: "History" }).first().click();
	const started = Date.now();
	await open();
	await rows.first().waitFor();
	console.log(`opened in ${Date.now() - started} ms`);
	const drawn = await rows.count();
	assert.ok(drawn < 200, `${drawn} rows drawn on opening`);
	// A cut chapter must not tint its best visible brew instead of its best.
	const tinted = () =>
		page.evaluate(
			() => document.querySelectorAll('article[class*="bg-crema-tint"]').length,
		);
	assert.equal(await tinted(), 0);

	// Scroll down in steps, as a wheel does, then leave and come back.
	const target = 20_000;
	for (let y = 0; y < target; y += 900) {
		await page.evaluate((to) => window.scrollTo(0, to), y);
		await page.waitForTimeout(25);
	}
	await page.waitForFunction(
		(to) => document.documentElement.scrollHeight > to + 2000,
		target,
	);
	await page.evaluate((to) => window.scrollTo(0, to), target);
	await page.waitForTimeout(150);
	assert.ok((await tinted()) > 0, "the best brew is tinted once drawn");
	const place = () =>
		page.evaluate(() => {
			const row = [...document.querySelectorAll("article")].findIndex(
				(el) => el.getBoundingClientRect().bottom > 100,
			);
			return `row ${row} at ${Math.round(window.scrollY)}`;
		});
	const before = await place();
	await page.getByRole("link", { name: "Library" }).first().click();
	await page.getByRole("heading", { name: "Brewers", exact: true }).waitFor();
	await page.goBack();
	await rows.first().waitFor();
	await page.waitForTimeout(700);
	assert.equal(await place(), before, "Back returns to the same row");
	await page.reload();
	await rows.first().waitFor();
	await page.waitForTimeout(900);
	assert.equal(await place(), before, "a reload does too");

	// Search looks through every brew, and starts from a short list again.
	await page.evaluate(() => window.scrollTo(0, 0));
	const search = page.getByRole("textbox", { name: /Search brews/ });
	await search.fill("very last");
	await page.waitForFunction(
		() => document.querySelectorAll("article").length === 1,
	);
	await search.fill("");
	await page.waitForFunction(
		() => document.querySelectorAll("article").length > 1,
	);
	assert.ok((await rows.count()) < 200, "a new list starts short");

	// The browser's find needs every row in the page.
	await page.keyboard.press("Control+f");
	await page.waitForFunction(
		(count) => document.querySelectorAll("article").length === count,
		BREWS,
	);
	assert.equal(await page.getByRole("button", { name: /Show all/ }).count(), 0);
	assert.deepEqual(errors, []);
	console.log("PASS history rows");
} finally {
	await browser.close();
}
