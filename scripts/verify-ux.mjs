// Run against an isolated browser: npm run dev -- --host 127.0.0.1, then node scripts/verify-ux.mjs.
// Seeds only the disposable Playwright context. Screenshots go to /tmp.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const browser = await chromium.launch({
	headless: true,
	...(process.env.CHROMIUM_EXECUTABLE_PATH
		? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH }
		: {}),
});
try {
	const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
	page.setDefaultTimeout(10000);
	const errors = [];
	page.on("pageerror", (e) => {
		errors.push(e.message);
		undefined;
	});
	await page.goto(BASE);
	await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		const bean = {
			id: 101,
			localId: "ux-bean",
			name: "Moonwalk",
			rating: 0,
			status: "New",
			roastLevel: 3,
			origin: ["Colombia"],
			process: ["Washed"],
			variety: [],
			brand: "Test Roaster",
			botanic: "Arabica",
			designation: "Pure Origin",
			flavors: [],
			finished: false,
			dominantNote: "Fruity",
		};
		await db.Beans.bulkPut([
			bean,
			{
				...bean,
				id: 102,
				localId: "ux-bean-2",
				name: "Altura",
				process: ["Natural"],
				status: "Excellent",
			},
		]);
		const brewer = {
			id: 201,
			localId: "ux-brewer",
			name: "Kitchen",
			method: "espresso",
			brand: "Test",
			model: "One",
		};
		await db.Machines.bulkPut([
			brewer,
			{ ...brewer, id: 202, localId: "ux-brewer-2" },
			{ id: 203, localId: "ux-brewer-3", name: "V60", method: "pour-over" },
		]);
		const recipe = {
			id: 301,
			localId: "ux-recipe",
			name: "Morning target",
			method: "espresso",
			beanId: 101,
			beanWeight: 18,
			brewWeight: 36,
			createdAt: new Date(),
		};
		await db.Recipes.bulkPut([
			recipe,
			{
				...recipe,
				id: 302,
				localId: "ux-recipe-2",
				name: "V60 target",
				method: "pour-over",
				waterTemp: 92,
			},
		]);
		await db.Brews.bulkPut([
			{
				id: 401,
				localId: "ux-brew1",
				beanId: 101,
				machineId: 201,
				recipeId: 301,
				method: "espresso",
				date: new Date(Date.now() - 86400000),
				grindSize: 12,
				beanWeight: 18,
				brewWeight: 36,
				extractionTime: "28",
				overallRating: 5,
				notes: "Chocolate finish",
			},
			{
				id: 402,
				localId: "ux-brew2",
				beanId: 101,
				machineId: 201,
				method: "espresso",
				date: new Date(),
				grindSize: 15,
				beanWeight: 18,
				brewWeight: 40,
				overallRating: 3,
			},
			{
				id: 403,
				localId: "ux-brew3",
				beanId: 101,
				machineId: 202,
				method: "espresso",
				date: new Date(Date.now() - 3 * 86400000),
				grindSize: 99,
			},
			{
				id: 404,
				localId: "ux-brew4",
				beanId: 101,
				machineId: 203,
				recipeId: 302,
				method: "pour-over",
				date: new Date(Date.now() - 4 * 86400000),
				waterTemp: 97,
			},
		]);
	});
	await page.goto(BASE + "/library");
	await page.getByRole("heading", { name: "Beans", exact: true }).waitFor();
	await page.getByRole("heading", { name: "Brewers", exact: true }).waitFor();
	const librarySearch = page.getByRole("searchbox", {
		name: "Search beans and brewers",
	});
	await librarySearch.fill("Moonwalk");
	await page
		.getByRole("status")
		.filter({ hasText: "1 of 2 beans, 0 of 3 brewers" })
		.waitFor();
	await librarySearch.fill("Kitchen");
	await page
		.getByRole("status")
		.filter({ hasText: "0 of 2 beans, 2 of 3 brewers" })
		.waitFor();
	await page.getByRole("button", { name: "Clear search" }).click();
	await page
		.getByRole("button", { name: "Clear search" })
		.waitFor({ state: "hidden" });
	assert.equal(await librarySearch.inputValue(), "");
	assert.ok(
		await librarySearch.evaluate((input) => input === document.activeElement),
	);
	await page
		.getByRole("combobox", { name: "Sort beans" })
		.selectOption("verdict");
	await page.waitForURL(/sort=verdict/);
	const bags = page
		.getByRole("list", { name: "Coffee bags" })
		.getByRole("button");
	await bags
		.first()
		.and(page.getByRole("button", { name: "Turn Altura" }))
		.waitFor();
	assert.deepEqual(
		await bags.evaluateAll((buttons) =>
			buttons.map((button) => button.getAttribute("aria-label")),
		),
		["Turn Altura", "Turn Moonwalk"],
	);
	await page.getByRole("button", { name: "Turn Altura" }).press("Enter");
	await page.getByRole("link", { name: "Coffee history for Altura" }).waitFor();
	await page.getByRole("button", { name: "Delete Altura" }).click();
	await page.getByRole("button", { name: "Confirm delete Altura" }).waitFor();
	await page.getByRole("button", { name: "Cancel" }).click();
	await page.getByRole("button", { name: "Turn Altura" }).click();
	await page
		.getByRole("button", { name: "Turn Altura", pressed: false })
		.waitFor();
	const brewerActions = page
		.getByRole("button", { name: "Actions for Kitchen" })
		.first();
	await brewerActions.press("Enter");
	const brewerMenu = page.getByRole("dialog", { name: "Actions for Kitchen" });
	assert.equal(
		await brewerMenu.getByRole("link", { name: "Edit" }).getAttribute("href"),
		"/log/machine?id=201",
	);
	await brewerMenu.getByRole("button", { name: "Delete" }).click();
	await brewerMenu.getByRole("button", { name: "Cancel" }).click();
	await brewerMenu.waitFor({ state: "hidden" });
	await page.screenshot({
		path: "/tmp/coffyyy-library-mobile.png",
		fullPage: true,
	});
	await page.locator('a[href="/history?brewer=201&view=timeline"]').click();
	await page.getByRole("heading", { name: "Kitchen" }).waitFor();
	const kitchenBrews = page.getByRole("button", { name: /Moonwalk Grind/ });
	await kitchenBrews.nth(1).waitFor();
	assert.equal(await kitchenBrews.count(), 2);
	assert.match(await kitchenBrews.nth(0).innerText(), /Grind\s*15/);
	assert.match(await kitchenBrews.nth(1).innerText(), /Grind\s*12/);
	await page.getByRole("textbox", { name: /Search brews/ }).fill("nonexistent");
	await page.getByRole("button", { name: "Clear filters" }).click();
	await kitchenBrews.nth(1).waitFor();
	assert.match(page.url(), /brewer=201/);
	await page.getByRole("link", { name: "Brewers", exact: true }).click();
	await page.waitForURL("**/library#brewers");
	await page.locator('a[href="/history?brewer=203&view=timeline"]').click();
	const pourOverBrew = page.getByRole("button", {
		name: /Moonwalk Grind not logged/,
	});
	await pourOverBrew.waitFor();
	await pourOverBrew.click();
	await page.getByText("V60 target", { exact: true }).waitFor();
	assert.equal(await page.getByText(/Water temp|97°C|\+5°C/).count(), 0);
	await page.goto(BASE + "/library?tab=recipes");
	await page
		.getByRole("link", { name: "View brews following Morning target" })
		.click();
	await page.getByText("Brews following").waitFor();

	await page.getByRole("link", { name: "Moonwalk", exact: true }).waitFor();
	await page
		.locator('a[href="/log/brew?fromBrew=401"]')
		.waitFor({ state: "attached" });
	assert.equal(await page.locator('a[href^="/log/brew?fromBrew="]').count(), 1);
	await page.getByRole("button", { name: "Timeline", exact: true }).click();
	await page.waitForURL(/view=timeline/);
	await page
		.getByRole("textbox", {
			name: "Search brews by bean, brewer, recipe or notes",
		})
		.fill("chocolate");
	await page.waitForURL(/q=chocolate/);
	await page.reload();
	await page
		.getByRole("textbox", {
			name: "Search brews by bean, brewer, recipe or notes",
		})
		.waitFor();
	assert.equal(
		await page
			.getByRole("textbox", {
				name: "Search brews by bean, brewer, recipe or notes",
			})
			.inputValue(),
		"chocolate",
	);

	assert.equal(
		await page
			.getByRole("button", { name: "Timeline", exact: true })
			.getAttribute("aria-pressed"),
		"true",
	);
	await page.screenshot({
		path: "/tmp/coffyyy-history-mobile.png",
		fullPage: true,
	});
	await page.goto(BASE + "/log/brew?fromBrew=401");
	await page
		.getByText(/Repeating your shot/)
		.filter({ visible: true })
		.waitFor();
	assert.equal(
		await page
			.getByRole("textbox", { name: "Grind", exact: true })
			.inputValue(),
		"12",
	);
	await page
		.getByRole("button", { name: "Already pulled it", exact: true })
		.click();
	assert.equal(
		await page
			.getByRole("textbox", { name: "Shot time in seconds" })
			.inputValue(),
		"",
	);
	await page
		.getByRole("textbox", { name: "Weight in the cup in grams" })
		.fill("36");
	await page
		.getByRole("button", { name: "Save the shot", exact: true })
		.click();
	await page
		.getByRole("group", { name: "Taste", exact: true })
		.getByRole("button", { name: "Balanced", exact: true })
		.click();
	await page.getByRole("button", { name: "Save notes", exact: true }).click();
	await page.getByText("Notes saved", { exact: true }).waitFor();
	const saved = await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		return await db.Brews.orderBy("date").reverse().first();
	});
	assert.equal(saved.grindSize, 12);
	assert.equal(saved.tasteScore, 0);
	assert.equal(saved.strengthScore, undefined);
	assert.equal(saved.overallRating, undefined);
	assert.equal(saved.notes, undefined);
	for (const width of [320, 390, 1280]) {
		await page.setViewportSize({ width, height: 900 });
		for (const route of [
			"/library",
			"/history?brewer=201&view=timeline",
			"/history?view=timeline",
			"/library?tab=recipes",
			"/beans/101",
		]) {
			await page.goto(BASE + route);
			await page.getByRole("heading", { level: 1 }).waitFor();
			assert.ok(
				await page.evaluate(
					() =>
						document.documentElement.scrollWidth <=
						document.documentElement.clientWidth,
				),
				`overflow ${width} ${route}`,
			);
		}
	}
	await page.evaluate(() => document.documentElement.classList.add("dark"));
	await page.waitForTimeout(500);
	await page.screenshot({
		path: "/tmp/coffyyy-recipes-dark.png",
		fullPage: true,
	});
	assert.deepEqual(errors, []);
	console.log(
		"PASS: shared Library search, reset and sort; Brewer identity, grind and temperature omission; recipe history and URL persistence; no overflow at 320/390/1280; no page errors.",
	);
} finally {
	await browser.close();
}
