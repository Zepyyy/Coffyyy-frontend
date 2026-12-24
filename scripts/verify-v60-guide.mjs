// Run against a local Vite server. Seeds a disposable Chromium context.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
});
try {
	const page = await browser.newPage({
		isMobile: true,
		hasTouch: true,
		viewport: { width: 390, height: 667 },
	});
	page.setDefaultTimeout(7000);
	await page.addInitScript(() => {
		window.cues = 0;
		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = function () {
			window.cues++;
			return play.call(this);
		};
	});
	await page.goto(base);
	await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		await db.Beans.put({
			id: 101,
			localId: "guide-bean",
			name: "Guide bean",
			status: "New",
			origin: [],
			process: [],
			variety: [],
			flavors: [],
		});
		await db.Recipes.put({
			id: 302,
			localId: "morning",
			name: "Two slow pours",
			beanId: 101,
			method: "pour-over",
			beanWeight: 18,
			grindSize: 21,
			brewWeight: 300,
			extractionTime: "150",
			pours: [
				{ atSeconds: 0, fraction: 0.3 },
				{ atSeconds: 52, fraction: 1 },
			],
			createdAt: new Date(),
		});
		await db.Machines.put({
			id: 201,
			localId: "guide-brewer",
			name: "Hario",
			method: "pour-over",
		});
	});

	const openSetup = () =>
		page.goto(base + "/log/brew?method=pour-over&bean=101");
	const button = (name) => page.getByRole("button", { name, exact: true });
	const timer = page.getByRole("timer", { name: "Time remaining" });
	const finish = button("Finish");
	const elapsed = page.getByLabel("Elapsed time · s");
	const pouredWater = page.getByLabel("Poured water · g");
	const jump = async (seconds) =>
		page.evaluate((seconds) => {
			const session = JSON.parse(
				sessionStorage.getItem("coffyyy.running-v60.v1"),
			);
			Date.now = () => session.startedAt + 1000 * seconds;
			document.dispatchEvent(new Event("visibilitychange"));
		}, seconds);
	const expectCue = async (label, scale, remaining) => {
		await page.getByText(label, { exact: true }).waitFor();
		await page.getByText(scale + " g on scale", { exact: true }).waitFor();
		assert.equal(await timer.textContent(), remaining);
	};
	await page.goto(base + "/home?bean=101");
	await page.getByRole("link", { name: "Pour-over guide" }).click();
	await page.getByText(/Grind 15 g at 23/).waitFor();
	await button("Start 3:00").click();
	await jump(0);
	await expectCue("Pour 1 of 3 · Add 75 g", 75, "3:00");
	for (const width of [320, 390]) {
		await page.setViewportSize({ width, height: width === 320 ? 568 : 667 });
		const rect = await finish.boundingBox();
		assert.ok(
			rect &&
				rect.y >= 0 &&
				rect.y + rect.height <= page.viewportSize().height - 64,
		);
		assert.equal(
			await page.evaluate(() => document.documentElement.scrollWidth),
			width,
		);
	}
	await jump(60);
	await expectCue("Pour 2 of 3 · Add 75 g", 150, "2:00");
	await jump(121);
	await expectCue("Pour 3 of 3 · Add 70 g", 220, "0:59");
	await jump(180);
	await page.getByText("Time’s up").waitFor();
	assert.equal(await timer.textContent(), "0:00");
	await page.waitForFunction(() => window.cues === 4);
	await finish.click();
	assert.equal(await elapsed.inputValue(), "180");
	assert.equal(await pouredWater.inputValue(), "220");
	await button("Cancel brew").click();
	await button("Start 3:00").or(button("Start 2:30")).waitFor();

	await openSetup();
	await page.getByRole("button", { name: /Two slow pours/ }).click();
	assert.equal(await page.getByLabel("Custom grind size").inputValue(), "21");
	await button("Start 2:30").click();
	await jump(52);
	await expectCue("Pour 2 of 2 · Add 210 g", 300, "1:38");
	await page.reload();
	await jump(64);
	await expectCue("Pour 2 of 2 · Add 210 g", 300, "1:26");
	await button("Cancel brew").click();
	await button("Start 3:00").or(button("Start 2:30")).waitFor();
	await openSetup();
	const water = page.getByRole("textbox", {
		name: "Water dial — type a value",
	});
	await water.fill("300");
	await water.press("Enter");
	await button("Four pours").click();
	await button("Start 3:00").click();
	await jump(46);
	await expectCue("Pour 2 of 4 · Add 75 g", 150, "2:14");
	await finish.click();
	assert.equal(await pouredWater.inputValue(), "300");
	assert.equal(await elapsed.inputValue(), "46");
	await pouredWater.fill("120");
	await button("Save brew").click();
	await button("Done").waitFor();
	await openSetup();
	await button("Start 3:00").click();
	await timer.waitFor();
	await page.getByText("Pour 1 of 3 · Add 75 g").waitFor();
	await page.goto(base + "/log/brew?fromBrew=1");
	await button("Cancel and repeat brew").click();
	await page.waitForFunction(
		() =>
			document.querySelector('[aria-label="Water dial — type a value"]')
				?.value === "120.0",
	);
	assert.equal(await button("Four pours").getAttribute("aria-pressed"), "true");
	await button("Start 3:00").click();
	await page.getByText("30 g on scale").waitFor();
	await finish.click();
	await elapsed.fill("182");
	await pouredWater.fill("247");
	await button("Save brew").click();
	await page.getByRole("button", { name: /Add taste notes/ }).click();
	await button("Rate 5 out of 5").click();
	await button("Save notes").click();
	await page.getByText("Notes saved", {exact:true}).waitFor();
	await page.goto(base + "/history");
	await page.getByText("Guide bean", { exact: true }).first().waitFor();
	const rows = await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		return db.Brews.toArray();
	});
	assert.equal(rows.length, 2);
	assert.equal(rows[0].starterPours, true);
	assert.ok(Number.isFinite(new Date(rows[0].date).getTime()));
	assert.equal(rows[1].overallRating, 5);
	assert.equal(rows[1].extractionTime, "182");
	assert.equal(rows[1].brewWeight, 247);
	assert.equal(rows[1].waterTemp, undefined);
	await openSetup();
	await page.getByText(/Best V60 for this bean/).waitFor();
	await page.getByRole("button", { name: /Two slow pours/ }).click();
	await button("Start 2:30").click();
	await jump(150);
	await finish.click();
	await button("Save brew").click();
	await button("Done").click();
	await page.getByRole("link", { name: /Brew Two slow pours again/ }).click();
	await button("Start 2:30").waitFor();
	console.log("V60 guide, recipe link, resume and repeat passed.");
} finally {
	await browser.close();
}
