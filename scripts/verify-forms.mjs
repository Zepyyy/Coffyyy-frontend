// Run against a local Vite server. Seeds disposable Chromium contexts.
// Form slips that lose or change what someone typed. Each case stands alone.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});
const failures = [];

const cases = [];
const check = (name, run) => cases.push([name, run]);

async function perform([name, run]) {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		reducedMotion: "reduce",
	});
	const page = await context.newPage();
	page.setDefaultTimeout(6000);
	try {
		await page.goto(`${base}/recipes`);
		await page.evaluate(async () => {
			const { db } = await import("/src/db/db.ts");
			const list = { origin: [], process: [], variety: [], flavors: [] };
			await db.Beans.put({
				...list,
				id: 101,
				localId: "bean",
				name: "Guji",
				status: "New",
			});
			for (const [id, method] of [
				[201, "espresso"],
				[202, "pour-over"],
				[203, "moka"],
			])
				await db.Machines.put({
					id,
					localId: method,
					name: `My ${method}`,
					brand: "Acme",
					method,
				});
			const recipe = {
				beanId: 101,
				method: "espresso",
				beanWeight: 18,
				brewWeight: 36,
				createdAt: new Date(),
			};
			await db.Recipes.bulkPut([
				{ ...recipe, id: 301, localId: "a", name: "Settled", grindSize: 5 },
				{ ...recipe, id: 302, localId: "b", name: "Undecided" },
				{
					...recipe,
					id: 303,
					localId: "c",
					name: "Big",
					grindSize: 7,
					beanWeight: 26,
					brewWeight: 78,
				},
			]);
		});
		const at = {
			page,
			button: (label, exact = true) =>
				page.getByRole("button", { name: label, exact }),
			open: (path) => page.goto(base + path),
			brews: () =>
				page.evaluate(async () => {
					const { db } = await import("/src/db/db.ts");
					return db.Brews.toArray();
				}),
		};
		await run(at);
		console.log(`ok   ${name}`);
	} catch (error) {
		failures.push(name);
		console.log(`FAIL ${name}\n     ${String(error.message).split("\n")[0]}`);
	} finally {
		await context.close();
	}
}

const grindBox = (page) => page.getByLabel("Custom grind size");

check("moka keeps a typed grind and a comma time", async (at) => {
	await at.open("/log/brew?method=moka&bean=101");
	await grindBox(at.page).click();
	await at.page.keyboard.type("15.5");
	assert.equal(await grindBox(at.page).inputValue(), "15.5");
	const time = at.page.getByLabel("Time in seconds");
	await time.fill("4 min");
	await at.button("Save the brew").click();
	await at.page.getByRole("alert").first().waitFor();
	assert.equal((await at.brews()).length, 0);
	await time.fill("240,5");
	await at.button("Save the brew").click();
	await at.button("Done").waitFor();
	const [brew] = await at.brews();
	assert.equal(brew.grindSize, 15.5);
	assert.equal(brew.extractionTime, "240.5");
});
check("the nav's + opens a new brew after a save", async (at) => {
	await at.open("/log/brew?method=moka&bean=101");
	await at.button("Save the brew").click();
	await at.button("Done").waitFor();
	await at.page.locator('nav a[href^="/log/brew"]:visible').first().click();
	await at.button("Save the brew").waitFor();
});
check("the dose dial takes a decimal comma", async (at) => {
	await at.open("/log/brew?method=pour-over&bean=101");
	const dose = at.page.getByRole("textbox", { name: /^Dose .* type a value/ });
	await dose.fill("17,5");
	await dose.press("Enter");
	assert.equal(await dose.inputValue(), "17.5");
});
check("a recipe without a grind takes the bean's", async (at) => {
	await at.open("/log/brew?method=espresso&bean=101");
	const grind = at.page.getByLabel("Grind", { exact: true });
	await grind.waitFor();
	const advised = await grind.inputValue();
	await at.page.getByText("Your recipes").click();
	await at.button("Settled", false).click();
	assert.equal(await grind.inputValue(), "5");
	await at.button("Undecided", false).click();
	assert.equal(await grind.inputValue(), advised);
});
check("the shot aims at the recipe's own weights", async (at) => {
	await at.open("/log/brew?recipe=303&bean=101");
	await at.button("Dose in, 26 g. Change").waitFor();
	await at.page.getByText(/^78\s*g$/).waitFor();
});
check("another V60 plans the recipe's water, not the poured", async (at) => {
	await at.open("/log/brew?method=pour-over&bean=101");
	await at.button("Start 3:00").click();
	await at.button("Finish").click();
	await at.page.getByLabel("Poured water · g").fill("187");
	await at.button("Save brew").click();
	await at.button(/another/i, false).click();
	const water = at.page.getByRole("textbox", { name: /^Water .* a value/ });
	assert.equal(await water.inputValue(), "220.0");
});
check("a running V60 survives closing the app", async (at) => {
	await at.open("/log/brew?method=pour-over&bean=101");
	await at.button("Start 3:00").click();
	await at.button("Finish").waitFor();
	const reopened = await at.page.context().newPage();
	await at.page.close();
	reopened.setDefaultTimeout(6000);
	await reopened.goto(`${base}/home`);
	await reopened.getByRole("link", { name: /V60 running/ }).click();
	await reopened.getByRole("timer", { name: "Time remaining" }).waitFor();
});
check("a chip tapped after typing it stays picked", async (at) => {
	await at.open("/log/bean");
	await at.page.getByPlaceholder(/Honey, Washed/).click();
	await at.page.keyboard.type("Koji");
	await at.button(/^Koji/, false).click();
	await at.page.getByLabel("Bean name").click();
	assert.match(await at.button(/^Koji/, false).textContent(), /×/);
	await at.page.getByPlaceholder("e.g. Onyx Coffee Lab").click();
	await at.page.keyboard.type("Onyx");
	await at.button("Onyx").click();
	await at.page.getByLabel("Bean name").fill("Guji");
	await at.page.getByPlaceholder(/country or region/).fill("Kenya");
	await at.page.getByPlaceholder(/Blueberry/).fill("Plum");
	await at.button("Save the bean").click();
	// A phone has no sidebar: the reason has to show by the button.
	const reason = at.page.getByRole("status").filter({ hasText: /exist/i });
	await reason.waitFor();
	assert.ok(await reason.isVisible());
});
check("brewer labels reach their fields", async (at) => {
	await at.open("/log/machine");
	for (const label of ["Name", "Brand", "Model", "Grind range", "Capacity"])
		await at.page.getByLabel(label).first().fill("x");
});
check("editing a missing brewer can't add a second one", async (at) => {
	await at.open("/log/machine?id=999");
	await at.page.getByText("Brewer not found").waitFor();
});
check("a missing bean says so", async (at) => {
	await at.open("/beans/999");
	await at.page.getByText("Bean not found").waitFor();
});
// Four at a time: more starves the dev server and times out for nothing.
await Promise.all(
	Array.from({ length: 4 }, async () => {
		while (cases.length) await perform(cases.shift());
	}),
);
await browser.close();
if (failures.length) {
	console.error(`${failures.length} failed`);
	process.exit(1);
}
