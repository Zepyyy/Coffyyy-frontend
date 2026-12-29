import assert from "node:assert/strict";
import { chromium } from "playwright";
import { seed } from "./seed.mjs";

// Every theme, chosen in Settings: it applies at once, survives a reload before
// the first paint, draws its ornament and its bags, and fits both screens.
const base = process.env.BASE_URL ?? "http://127.0.0.1:5183";
const LOOKS = [
	["Whitework", "whitework"],
	["Original", "original"],
];
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});

/** Share of a canvas that has been drawn on. */
const inked = (canvas) =>
	canvas.evaluate((c) => {
		const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
		let drawn = 0;
		for (let i = 3; i < data.length; i += 4) if (data[i]) drawn++;
		return drawn / (data.length / 4);
	});

async function check(width, height) {
	const page = await browser.newPage({
		viewport: { width, height },
		reducedMotion: "reduce",
	});
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto(`${base}/home`);
	await seed(page);
	await page.reload();
	assert.equal(
		await page.locator("html").getAttribute("data-look"),
		"whitework",
	);
	const papers = new Set();
	for (const [name, id] of [...LOOKS.slice(1), LOOKS[0]]) {
		await page.getByRole("button", { name: "Settings" }).click();
		await page.getByRole("radio", { name: new RegExp(`^${name}`) }).click();
		assert.equal(await page.locator("html").getAttribute("data-look"), id);
		// Painted backgrounds are offered with the original look only.
		assert.equal(
			await page.getByRole("radio", { name: "Kyoto rain" }).count(),
			id === "original" ? 1 : 0,
		);
		await page.keyboard.press("Escape");
		for (const side of ["light", "dark"]) {
			const css = await page.evaluate(() => ({
				paper: getComputedStyle(document.body).backgroundColor,
				chrome: document.querySelector("meta[name=theme-color]").content,
				wide: document.documentElement.scrollWidth - innerWidth,
			}));
			assert.ok(css.wide <= 0, `${name} ${side} scrolls sideways at ${width}`);
			papers.add(css.chrome);
			if (id === "original") {
				await page.locator(".journal-cover img").waitFor();
				// No ornament of its own; a bean's crest is not one.
				assert.equal(
					await page.locator("main canvas:not([data-crest])").count(),
					0,
				);
			} else {
				const cover = page.locator(".on-cloth canvas").first();
				await cover.waitFor();
				await page.waitForTimeout(150);
				assert.ok((await inked(cover)) > 0.02, `${name} ${side} cover is bare`);
			}
			await page.getByRole("button", { name: "Toggle theme" }).click();
		}
		// index.html must dress the page before any script of ours has run.
		await page.route("**/src/main.tsx*", (route) => route.abort());
		await page.route("**/assets/*.js", (route) => route.abort());
		await page.reload({ waitUntil: "domcontentloaded" });
		assert.equal(await page.locator("html").getAttribute("data-look"), id);
		await page.unrouteAll();
		await page.goto(`${base}/library`);
		await page.locator(".pack-table-face img").first().waitFor();
		await page.goto(`${base}/home`);
		await page.getByRole("heading", { level: 1 }).waitFor();
	}
	assert.equal(papers.size, LOOKS.length * 2);
	assert.deepEqual(errors, []);
	await page.close();
	console.log(`${LOOKS.length} themes passed at ${width}px`);
}

try {
	await Promise.all([check(1440, 900), check(390, 844)]);
} finally {
	await browser.close();
}
