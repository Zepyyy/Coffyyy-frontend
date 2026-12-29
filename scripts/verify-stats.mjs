import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BASE, seed } from "./seed.mjs";

// Correcting a bean, and the Stats page, on a phone and a desktop. Start Vite
// on 5183; only disposable data is seeded.
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});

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

	// Nothing brewed yet.
	await page.goto(`${BASE}/stats`);
	await page.getByText("Nothing to count yet").waitFor();

	await seed(page);
	await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		const first = await db.Beans.get(101);
		await db.Beans.update(101, { status: "Mid", flavors: ["Plum"] });
		await db.Beans.bulkPut(
			[102, 103].map((id) => ({
				...first,
				id,
				localId: `bean-${id}`,
				name: `Bean ${id}`,
				origin: ["Ethiopia"],
				status: "Good",
			})),
		);
		const shot = (id, beanId, overallRating, seconds) => ({
			id,
			localId: `brew-${id}`,
			beanId,
			machineId: 201,
			method: "espresso",
			date: new Date(Date.now() - (500 - id) * 86_400_000),
			grindSize: 10,
			beanWeight: 18,
			brewWeight: 36,
			extractionTime: String(seconds),
			overallRating,
		});
		await db.Brews.bulkPut([
			shot(411, 102, 2, 12),
			shot(412, 102, 5, 27),
			shot(413, 103, 3, 15),
			shot(414, 103, 4, 30),
			shot(415, 103, undefined, 30),
		]);
	});

	// Correct a bean: only what changed is written, the rest stays.
	const before = await bean(page);
	await page.goto(`${BASE}/beans/101`);
	await page.getByRole("link", { name: "Edit bean" }).click();
	const name = page.getByLabel("Bean name");
	assert.equal(await name.inputValue(), "Moonwalk");
	await fits("Edit bean");
	await name.fill("Bean 102");
	await page.getByRole("button", { name: "Save the bean" }).click();
	await page.getByText("Another bean is already called Bean 102.").waitFor();
	await name.fill("Moonwalk II ");
	await page.getByPlaceholder("e.g. Guji").fill("Huila");
	await page.getByRole("button", { name: "Save the bean" }).click();
	await page.getByRole("heading", { name: "Moonwalk II" }).waitFor();
	await page.getByText("Huila, Colombia").first().waitFor();
	assert.deepEqual(await bean(page), {
		...before,
		name: "Moonwalk II",
		region: ["Huila"],
	});
	await page.goto(`${BASE}/beans/999/edit`);
	await page.getByText("Bean not found").waitFor();

	// Stats: from the header, or from Home on a phone.
	await page.goto(`${BASE}/home`);
	await page.getByRole("link", { name: /^Stats/ }).click();
	await page.getByRole("heading", { name: "You like Ethiopia most" }).waitFor();
	await page
		.getByRole("heading", { name: "Your good shots run 27 to 30 seconds" })
		.waitFor();
	await page
		.getByRole("heading", { name: "3 of 3 got to 4★, usually by cup 2" })
		.waitFor();
	await page.getByText("1 cup without a rating: Bean 103").waitFor();
	await page.getByRole("img", { name: /^Rating by shot time/ }).waitFor();
	await fits("Stats");
	await page
		.getByRole("link", { name: "Bean 102 · ", exact: false })
		.first()
		.click();
	await page.getByRole("heading", { name: "Bean 102" }).waitFor();
	await page.goto(`${BASE}/history`);
	await page
		.getByRole("main")
		.getByRole("link", { name: "Stats", exact: true })
		.click();
	await page.getByRole("heading", { name: "Stats", level: 1 }).waitFor();

	// A file adds to the journal; what is here stays as it is.
	await page.getByRole("button", { name: /sync/i }).first().click();
	await page.locator("input[type=file]").setInputFiles({
		name: "old.json",
		mimeType: "application/json",
		buffer: Buffer.from(
			JSON.stringify({
				schemaVersion: 4,
				beans: [{ ...before, id: undefined, localId: "ux-bean", region: [] }],
				machines: [],
				recipes: [],
				brews: [
					{
						localId: "old-moka",
						method: "moka",
						beanLocalId: "ux-bean",
						beanWeight: 0,
						brewWeight: 0,
						grindSize: 36,
						overallRating: 4,
						date: "2025-09-14T10:00:00.000Z",
					},
				],
			}),
		),
	});
	await page.getByText("1 brew in this file, 1 new here.").waitFor();
	await page.getByRole("button", { name: "Add to journal" }).click();
	await page.getByText(/^1 brew added/).waitFor();
	assert.equal((await bean(page)).name, "Moonwalk II");
	await page.goto(`${BASE}/recap/2025`);
	await page.getByText("1 cup, 1 coffee.").waitFor();
	await page.goto(`${BASE}/beans/101?method=moka`);
	await page.getByText("2025", { exact: true }).waitFor();
	assert.equal(await page.getByText("0g", { exact: true }).count(), 0);
	await fits("Bean page with an old brew");
	assert.deepEqual(errors, []);
	await page.close();
}

try {
	await Promise.all([check(390, 844), check(320, 640), check(1280, 900)]);
	console.log("Stats and bean editing: pass");
} finally {
	await browser.close();
}
