import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BASE, seed } from "./seed.mjs";

// A bean's bags (roast date, empty, bought again) and the yearly recap, on a
// phone and a desktop. Start Vite on 5183; only disposable data is seeded.
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});

const year = new Date().getFullYear();
const inSeason = [0, 11].includes(new Date().getMonth());
const lastYear = new Date(year - 1, 11, 30, 9);
/** A date input's value, `days` ago. */
const daysAgo = (days) => {
	const date = new Date();
	date.setDate(date.getDate() - days);
	return date.toLocaleDateString("sv");
};

const bean = (page) =>
	page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		return db.Beans.get(101);
	});

async function check(width, height) {
	const page = await browser.newPage({
		viewport: { width, height },
		reducedMotion: "reduce",
	});
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	const fits = async (where) =>
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
			`${where} scrolls sideways at ${width}`,
		);
	await seed(page);
	await page.evaluate(
		async ([before, after]) => {
			const { db } = await import("/src/db/db.ts");
			await db.Brews.update(401, { date: new Date(before) });
			await db.Brews.update(402, { date: new Date(after) });
		},
		[+lastYear, +new Date(year, 0, 1)],
	);

	// One bag, dated from its first brew once it has something to say.
	await page.goto(`${BASE}/beans/101`);
	const roasted = page.getByLabel("Roasted");
	await roasted.fill(daysAgo(14));
	await roasted.blur();
	await page.getByText("14 days off roast").waitFor();
	assert.deepEqual((await bean(page)).bags, [
		{
			startedAt: lastYear.toISOString(),
			roastedOn: daysAgo(14),
		},
	]);
	await page.getByRole("button", { name: "Bag empty" }).click();
	await page.getByText("Bag empty since today").waitFor();
	assert.equal((await bean(page)).finished, true);
	await page.getByRole("button", { name: "Not empty yet" }).click();
	await page.getByText("14 days off roast").waitFor();
	await page.getByRole("button", { name: "Bag empty" }).click();
	await page.getByRole("button", { name: "I bought it again" }).click();
	await page.getByText("Bag 2").waitFor();
	assert.equal(await page.getByLabel("Roasted").inputValue(), "");
	const { bags, finished } = await bean(page);
	assert.equal(finished, false);
	assert.equal(bags.length, 2);
	assert.equal(bags[0].roastedOn, daysAgo(14));
	assert.ok(bags[0].emptiedAt);
	await fits("Bean page");

	// A new bean: a typed region stays out of the country.
	await page.goto(`${BASE}/log/bean`);
	await page.getByLabel("Bean name").fill("Santa Clara");
	await page.getByLabel(/Roast date/).fill(daysAgo(8));
	await page.getByPlaceholder("e.g. Ethiopia").fill("costa rica");
	await page.getByPlaceholder("e.g. Guji").fill("Tarrazu");
	await page.getByPlaceholder("e.g. Honey, Washed…").fill("Honey");
	await page.getByPlaceholder("e.g. Blueberry, Dark chocolate…").fill("Plum");
	await page.getByRole("button", { name: "Save the bean" }).click();
	await page.getByText("Santa Clara is in the library.").waitFor();
	const added = await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		return db.Beans.where("name").equals("Santa Clara").first();
	});
	assert.deepEqual(added.origin, ["Costa Rica"]);
	assert.deepEqual(added.region, ["Tarrazu"]);
	assert.equal(added.bags[0].roastedOn, daysAgo(8));

	// The recap: always from History, from Home in December and January.
	await page.goto(`${BASE}/home`);
	await page.getByRole("heading", { name: "Beans", exact: true }).waitFor();
	const offer = page.getByRole("link", { name: /^Your \d+ in coffee/ });
	if (inSeason) await offer.waitFor();
	else assert.equal(await offer.count(), 0);
	await page.goto(`${BASE}/history`);
	await page.getByRole("link", { name: "Year in coffee" }).click();
	await page.getByRole("heading", { name: `${year} in coffee` }).waitFor();
	await page.getByText("1 cup, 1 coffee, 18 g of beans.").waitFor();
	await page.getByRole("link", { name: /^Moonwalk · .*3★$/ }).waitFor();
	await fits("Recap");
	await page.getByRole("link", { name: String(year - 1) }).click();
	await page.getByRole("heading", { name: "The 5★ cup" }).waitFor();
	await page.goto(`${BASE}/recap/2019`);
	await page.getByText("Nothing brewed in 2019").waitFor();
	assert.deepEqual(errors, []);
	await page.close();
}

try {
	await Promise.all([check(390, 844), check(320, 640), check(1280, 900)]);
	console.log("Recap and bags: pass");
} finally {
	await browser.close();
}
