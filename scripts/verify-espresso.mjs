// The morning espresso, start to finish. Run against a local Vite server.
// Seeds a disposable Chromium context. SHOTS=<dir> also saves screenshots.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const shots = process.env.SHOTS;
const dark = process.env.THEME === "dark";
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
});

async function morning(width, height) {
	const context = await browser.newContext({
		isMobile: true,
		hasTouch: true,
		viewport: { width, height },
	});
	const errors = [];
	let page;
	async function open() {
		page = await context.newPage();
		page.setDefaultTimeout(7000);
		page.on("pageerror", (error) => errors.push(error.message));
	}
	await open();
	await page.goto(base);
	await page.evaluate(async (dark) => {
		if (dark) localStorage.setItem("theme", "dark");
		const { db } = await import("/src/db/db.ts");
		const bean = {
			status: "New",
			origin: ["Ethiopia"],
			process: [],
			variety: [],
			flavors: [],
		};
		await db.Beans.bulkPut([
			{ ...bean, id: 101, localId: "guji", name: "Guji Natural" },
			{ ...bean, id: 102, localId: "huila", name: "Huila" },
		]);
		await db.Machines.bulkPut([
			{ id: 201, localId: "linea", name: "Linea", method: "espresso" },
			{ id: 202, localId: "bialetti", name: "Bialetti", method: "moka" },
		]);
		await db.Recipes.put({
			id: 301,
			localId: "short",
			name: "Short one",
			beanId: 101,
			method: "espresso",
			beanWeight: 18,
			grindSize: 10,
			brewWeight: 27,
			extractionTime: "26",
			createdAt: new Date(),
		});
		// Yesterday's gusher, logged with the old words.
		await db.Brews.bulkPut([
			{
				id: 401,
				localId: "yesterday",
				beanId: 101,
				machineId: 201,
				method: "espresso",
				beanWeight: 18,
				brewWeight: 44,
				grindSize: 8,
				extractionTime: "9",
				flow: "Even",
				date: new Date(Date.now() - 86_400_000),
			},
			{
				id: 402,
				localId: "moka-old",
				beanId: 102,
				machineId: 202,
				method: "moka",
				beanWeight: 15,
				brewWeight: 100,
				grindSize: 16,
				extractionTime: "240",
				date: new Date(Date.now() - 2 * 86_400_000),
			},
		]);
	}, dark);

	const button = (name) => page.getByRole("button", { name, exact: true });
	const cup = () =>
		page.getByRole("textbox", { name: "Weight in the cup in grams" });
	const time = () =>
		page.getByRole("textbox", { name: "Shot time in seconds" });
	const grind = () => page.getByRole("textbox", { name: "Grind", exact: true });
	const timer = () => page.getByRole("timer");
	const pressed = (name) => button(name).getAttribute("aria-pressed");
	const jump = (seconds) =>
		page.evaluate((seconds) => {
			const { startedAt } = JSON.parse(
				localStorage.getItem("coffyyy.open-shot.v1"),
			);
			Date.now = () => startedAt + 1000 * seconds;
			document.dispatchEvent(new Event("visibilitychange"));
		}, seconds);
	const brews = () =>
		page.evaluate(async () => {
			const { db } = await import("/src/db/db.ts");
			return db.Brews.orderBy("id").toArray();
		});
	const fits = async (stage) => {
		assert.equal(
			await page.evaluate(() => document.documentElement.scrollWidth),
			width,
			`${stage} overflows at ${width}`,
		);
		if (shots) {
			await page.waitForTimeout(600);
			await page.screenshot({
				path: `${shots}/${stage}-${width}-${dark ? "dark" : "light"}.png`,
			});
		}
	};
	const onScreen = async (locator) => {
		const box = await locator.boundingBox();
		assert.ok(box && box.y >= 0 && box.y + box.height <= height - 64);
		assert.ok(box.height >= 44);
	};

	// Before: the plan comes from yesterday's shot, and nothing else does.
	await page.goto(base + "/log/brew?method=espresso&bean=101");
	await page.getByRole("heading", { name: "Go finer: 6" }).waitFor();
	assert.equal(await grind().inputValue(), "6");
	await page.getByText(/ran too fast: 44 g in 9s/).waitFor();
	assert.equal(await page.getByText("How did it flow?").count(), 0);
	assert.equal(await page.getByRole("slider").count(), 0);
	await onScreen(button("Start the shot"));
	await fits("1-plan");
	await button("Grind, less").click();
	assert.equal(await grind().inputValue(), "5");
	await button("Back to 6").click();
	await grind().fill("6,5");
	await grind().press("Enter");
	assert.equal(await grind().inputValue(), "6.5");
	await button("Back to 6").click();
	await page.getByRole("button", { name: /^Dose in, 18 g/ }).click();
	await button("Dose in grams, less").click();
	await page.getByText("35g", { exact: true }).waitFor();
	await button("Dose in grams, more").click();
	await page.getByText("36g", { exact: true }).waitFor();

	// Recipes stay available, folded.
	await page.getByText("What you used before, and recipes").click();
	await page.getByRole("button", { name: /Short one/ }).click();
	await page.getByRole("heading", { name: "Short one" }).waitFor();
	assert.equal(await grind().inputValue(), "10");
	await button("No recipe").click();
	assert.equal(await grind().inputValue(), "6");

	// Pulling: one clock that outlives a reload and a closed tab.
	await button("Start the shot").click();
	await jump(12);
	assert.equal(await timer().textContent(), "12");
	await page.getByText("Still early").waitFor();
	await page.getByText("Stop at 36g", { exact: true }).waitFor();
	await onScreen(button("Stop"));
	await fits("2-pulling");
	await page.reload();
	await jump(14);
	assert.equal(await timer().textContent(), "14");
	await page.close();
	await open();
	await page.goto(base + "/log/brew");
	await timer().waitFor();
	await jump(28);
	await page.getByText("Right on time").waitFor();
	await fits("2-pulling-ready");
	await jump(10);
	await button("Stop").click();

	// Result: the yield is asked, the time known, the flow read off it.
	assert.equal(await cup().inputValue(), "");
	assert.equal(await time().inputValue(), "10");
	assert.equal(await button("Save the shot").isDisabled(), true);
	await page.getByText("Enter the weight in the cup to save.").waitFor();
	await fits("3-result-empty");
	await cup().fill("38,5");
	await cup().press("Enter");
	assert.equal(await cup().inputValue(), "38.5");
	assert.equal(await pressed("Too fast"), "true");
	await button("Too fast").click();
	assert.equal(await pressed("Too fast"), "false");
	await button("Too fast").click();
	await page.reload();
	assert.equal(await cup().inputValue(), "38.5");
	await fits("3-result");
	await button("Save the shot").dblclick();

	// Saved: tasting is open, and the next grind follows from this shot.
	await page.getByText("Go finer: 4", { exact: true }).waitFor();
	await fits("4-saved");
	let rows = await brews();
	assert.equal(rows.length, 3);
	const first = rows[2];
	assert.equal(first.grindSize, 6);
	assert.equal(first.beanWeight, 18);
	assert.equal(first.brewWeight, 38.5);
	assert.equal(first.extractionTime, "10");
	assert.equal(first.flow, "Too fast");
	assert.equal(first.method, "espresso");
	assert.equal(first.beanId, 101);
	assert.equal(first.notes, undefined);
	assert.equal(
		await page.evaluate(() => localStorage.getItem("coffyyy.open-shot.v1")),
		null,
	);
	await button("Rate 5 out of 5").click();
	await button("Save notes").click();
	await page.getByText("Stay at 6").waitFor();

	// Another one, pulled before opening the app.
	await page.getByRole("button", { name: /Log another shot/ }).click();
	await page.getByRole("heading", { name: "Stay at 6" }).waitFor();
	assert.equal(await grind().inputValue(), "6");
	await button("Already pulled it").click();
	assert.equal(await time().inputValue(), "");
	assert.equal(await cup().inputValue(), "");
	await page
		.getByRole("button", { name: /^\d+ g in the cup$/ })
		.nth(2)
		.click();
	for (const name of ["Perfect", "Too fast", "Too slow", "One-sided"])
		assert.equal(await pressed(name), "false");
	await time().fill("soon");
	assert.equal(await button("Save the shot").isDisabled(), true);
	await time().fill("");
	await button("One-sided").click();
	await button("Save the shot").click();
	await page.getByText("Stay at 6, fix the puck").waitFor();
	rows = await brews();
	assert.equal(rows.length, 4);
	assert.equal(rows[3].extractionTime, "");
	assert.equal(rows[3].flow, "One-sided");
	await button("Later").click();
	await button("Done").click();
	await page.waitForURL("**/home");

	// Enter in the time field ends typing, it doesn't save. A shot left there is
	// offered on Home, and its notes survive a sync that renews row keys.
	await page.goto(base + "/log/brew?bean=102");
	await button("Already pulled it").click();
	await page
		.getByRole("button", { name: /^\d+ g in the cup$/ })
		.first()
		.click();
	await time().fill("28");
	await time().press("Enter");
	assert.equal((await brews()).length, 4);
	await page.goto(base + "/home");
	await page.getByRole("link", { name: /Shot not saved yet/ }).click();
	assert.equal(await time().inputValue(), "28");
	await button("Save the shot").click();
	await button("Balanced").click();
	await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		const { id, ...row } = await db.Brews.orderBy("date").last();
		await db.Brews.delete(id);
		await db.Brews.add({ ...row, id: id + 50 });
	});
	await button("Save notes").click();
	await page.getByText("Notes saved", { exact: true }).waitFor();
	rows = await brews();
	assert.equal(rows.length, 5);
	const kept = rows.reduce((a, b) => (+b.date > +a.date ? b : a));
	assert.equal(kept.beanId, 102);
	assert.equal(kept.tasteScore, 0);

	// A recipe without a grind leaves it to the bean's advice.
	const advised = await page.evaluate(async () => {
		const { db } = await import("/src/db/db.ts");
		await db.Recipes.put({
			id: 302,
			localId: "open-grind",
			name: "Any grind",
			beanId: 101,
			method: "espresso",
			beanWeight: 18,
			brewWeight: 30,
			createdAt: new Date(),
		});
		const { getShotAdvice } = await import("/src/lib/data.ts");
		return (await getShotAdvice(101)).grind;
	});
	await page.goto(base + "/log/brew?recipe=302");
	await page.getByRole("heading", { name: "Any grind" }).waitFor();
	await page.waitForFunction(
		() =>
			!Array.from(document.querySelectorAll("button")).find(
				(b) => b.textContent === "Start the shot",
			)?.disabled,
	);
	assert.equal(await grind().inputValue(), String(advised));

	// An open shot never traps: cancel returns to its setup, or to the link.
	await page.goto(base + "/log/brew?bean=101");
	await button("Start the shot").click();
	await jump(5);
	await button("Cancel this shot").click();
	await button("Start the shot").click();
	await timer().waitFor();
	await page.goto(base + "/log/brew?bean=102");
	await button("Drop this shot and open the other").click();
	await page.getByRole("button", { name: "Change bean, Huila" }).waitFor();
	await page.getByRole("heading", { name: /^(Stay at|Go) / }).waitFor();
	assert.equal((await brews()).length, 5);

	// Moka keeps its form, without the last brew's time.
	await page.goto(base + "/log/brew?method=moka&bean=102");
	await page
		.getByText(/Started from your last brew/)
		.filter({ visible: true })
		.waitFor();
	assert.equal(
		await page.getByRole("textbox", { name: "Time in seconds" }).inputValue(),
		"",
	);
	assert.deepEqual(errors, []);
	await context.close();
}

try {
	await morning(390, 844);
	await morning(320, 568);
	console.log("Espresso morning passed at 390 and 320.");
} finally {
	await browser.close();
}
