import assert from "node:assert/strict";
import { chromium } from "playwright";
import { seed } from "./seed.mjs";

// Whitework's secret: press the one emerald cherry and its thread becomes a
// hummingbird that dyes the garden. Press it again and the page is as it was.
const base = process.env.BASE_URL ?? "http://127.0.0.1:5183";
const shots = process.env.SHOTS;
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});

/** Share of a canvas's ink that is green. */
const green = (canvas) =>
	canvas.evaluate((c) => {
		const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
		let ink = 0;
		let dyed = 0;
		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] < 200) continue;
			ink++;
			if (data[i + 1] > data[i] + 30 && data[i + 1] > data[i + 2]) dyed++;
		}
		return dyed / ink;
	});
const pixels = (canvas) => canvas.evaluate((c) => c.toDataURL());

async function open(width, height, motion) {
	const page = await browser.newPage({
		viewport: { width, height },
		reducedMotion: motion ? "no-preference" : "reduce",
	});
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto(`${base}/home`);
	await seed(page);
	await page.reload();
	const shot = async (name) =>
		shots && page.screenshot({ path: `${shots}/${width}-${name}.png` });
	return { page, errors, shot, cherry: page.locator(".emerald-cherry") };
}
const until = async (what, check, timeout = 30_000) => {
	const end = Date.now() + timeout;
	while (!(await check())) {
		assert.ok(Date.now() < end, `never happened: ${what}`);
		await new Promise((r) => setTimeout(r, 150));
	}
};

async function moving(width, height) {
	const { page, errors, shot, cherry } = await open(width, height, true);
	const cover = page.locator(".on-cloth canvas").first();
	const bird = page.locator("canvas[data-emerald]");
	await cherry.waitFor();
	assert.equal(await cherry.count(), 1);
	const before = await pixels(cover);
	assert.ok((await green(cover)) < 0.05);
	await cherry.click();
	await until("Home turns green", async () => (await green(cover)) > 0.4);
	await shot("dyed");

	if (width > 640) {
		// It comes along to the next page and starts on that one.
		await page.getByRole("link", { name: "Library", exact: true }).first().click();
		const margins = page.locator("main canvas").first();
		await until("Library turns green", async () => (await green(margins)) > 0.4);
		await shot("library");
		// Nothing to drink where coffee is being made, so it goes.
		await page.goBack();
	}
	await cherry.waitFor();
	await until("Home turns green again", async () => (await green(cover)) > 0.4);
	await cherry.click();
	await until("the bird winds itself in", async () => !(await bird.count()));
	assert.equal(await pixels(cover), before, "Home is not as it was");
	assert.deepEqual(errors, []);
	await page.close();
	console.log(`the emerald flies and comes home at ${width}px`);
}

async function still() {
	const { page, errors, shot, cherry } = await open(1440, 900, false);
	const cover = page.locator(".on-cloth canvas").first();
	const bird = page.locator("canvas[data-emerald]");
	await cherry.waitFor();
	const before = await pixels(cover);
	await cherry.click();
	await bird.waitFor({ state: "attached" });
	assert.ok((await green(cover)) > 0.4);
	await page.waitForTimeout(200);
	await shot("still");
	await page.getByRole("button", { name: "Settings" }).click();
	await page.getByRole("radio", { name: /^Original/ }).click();
	await page.waitForTimeout(200);
	assert.equal(await cherry.count(), 0);
	await page.getByRole("radio", { name: /^Whitework/ }).click();
	await page.keyboard.press("Escape");
	await cherry.click();
	await until("the bird is put away", async () => !(await bird.count()), 5000);
	assert.equal(await pixels(cover), before);
	assert.deepEqual(errors, []);
	await page.close();
	console.log("with motion off, the garden changes at once");
}

try {
	await Promise.all([moving(1440, 900), moving(390, 844), still()]);
} finally {
	await browser.close();
}
