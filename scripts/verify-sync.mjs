// Sync must never lose a journal. Run against a local Vite dev server.
// The cloud is a stub in this file: no request leaves the machine.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
});

const CODE = "test-sync-code-0123456789";
const bean = (localId, name) => ({
	localId,
	name,
	rating: 0,
	roastLevel: 3,
	origin: ["Ethiopia"],
	region: [],
	process: [],
	variety: [],
	brand: "",
	flavors: [],
	status: "New",
	dominantNote: "",
	botanic: "",
	designation: "",
	finished: false,
});
const journal = () => ({
	schemaVersion: 5,
	beans: [bean("guji", "Guji Natural"), bean("huila", "Huila")],
	machines: [
		{
			localId: "v60",
			name: "V60",
			brand: "",
			method: "pour-over",
			purchaseDate: "",
			model: "",
			grindRange: "",
			capacity: "",
		},
	],
	brews: ["one", "two"].map((localId, day) => ({
		localId,
		beanLocalId: "guji",
		machineLocalId: "v60",
		method: "pour-over",
		beanWeight: 15,
		brewWeight: 250,
		grindSize: 20,
		overallRating: 4,
		date: `2026-12-0${day + 1}T08:00:00.000Z`,
	})),
	recipes: [
		{
			localId: "morning",
			name: "Morning V60",
			method: "pour-over",
			beanWeight: 15,
			brewWeight: 250,
			createdAt: "2026-12-01T08:00:00.000Z",
		},
	],
});

/** A browser with its own stubbed cloud. `cloud.get`/`cloud.put` override replies. */
async function device(name, check) {
	const cloud = { version: 7, snapshot: journal(), calls: [] };
	const context = await browser.newContext({
		viewport: { width: 1200, height: 900 },
	});
	const errors = [];
	await context.route(`${base}/api/**`, async (route) => {
		const request = route.request();
		const path = new URL(request.url()).pathname.replace("/api", "");
		cloud.calls.push(`${request.method()} ${path}`);
		const json = (body, status = 200) => route.fulfill({ status, json: body });
		if (path === "/auth/sync/csrf") return json({ csrfToken: "t" });
		if (path === "/auth/sync/session")
			return json({ authenticated: true, workspaceId: 1 });
		if (path === "/auth/sync/pair")
			return json({ connected: true, workspaceId: 1, csrfToken: "t" });
		if (path === "/auth/sync/logout") return json({});
		if (path !== "/workspace/snapshot") return route.abort();
		const reply = cloud[request.method().toLowerCase()];
		if (reply) return reply(route, json);
		if (request.method() === "PUT") {
			cloud.snapshot = request.postDataJSON();
			cloud.version++;
		}
		return json({ version: cloud.version, snapshot: cloud.snapshot });
	});
	await context.route(`${base}/seed-only`, (route) =>
		route.fulfill({ contentType: "text/html", body: "<p>seeding</p>" }),
	);
	const page = await context.newPage();
	page.setDefaultTimeout(10_000);
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("dialog", (dialog) => dialog.accept());
	const counts = () =>
		page.evaluate(async () => {
			const { db } = await import("/src/db/db.ts");
			return { beans: await db.Beans.count(), brews: await db.Brews.count() };
		});
	/** Starts this device as already synced with the cloud. */
	const enroll = async () => {
		// A page without the app, which would sync before the check is set up.
		await page.goto(`${base}/seed-only`);
		await page.evaluate(
			async ({ snapshot, version, code }) => {
				const workspace = await import("/src/lib/api/workspace.ts");
				const { snapshotHash } = await import("/src/lib/api/snapshotSchema.ts");
				const { saveEnrollment } = await import("/src/db/sync/enrollment.ts");
				await workspace.replaceLocalSnapshot(snapshot);
				await saveEnrollment({
					workspaceId: 1,
					syncCode: code,
					paused: false,
					cloudVersion: version,
					lastSyncedHash: snapshotHash(snapshot),
					baseSnapshot: snapshot,
				});
			},
			{ snapshot: cloud.snapshot, version: cloud.version, code: CODE },
		);
	};
	const puts = () => cloud.calls.filter((call) => call.startsWith("PUT"));
	const status = (label) =>
		page.getByRole("button", { name: label, exact: true }).waitFor();
	try {
		await check({ page, context, cloud, counts, enroll, puts, status });
		assert.deepEqual(errors, []);
		console.log(`ok  ${name}`);
	} catch (error) {
		console.error(`FAIL ${name}\n`, error, cloud.calls);
		process.exitCode = 1;
	} finally {
		await context.close();
	}
}

const checks = [
	device("a failed first download never endangers the cloud", async (d) => {
		d.cloud.get = (_route, json) => json({ message: "down" }, 503);
		await d.page.goto(`${base}/library`);
		await d.page.getByRole("button", { name: "Cloud sync" }).click();
		await d.page.getByLabel("Sync code").fill(CODE);
		await d.page.getByRole("button", { name: "Connect", exact: true }).click();
		await d.page.getByText("Could not reach the cloud.").waitFor();
		d.cloud.get = undefined;
		await d.page.reload();
		await d.status("Saved to cloud");
		assert.deepEqual(await d.counts(), { beans: 2, brews: 2 });
		assert.deepEqual(d.puts(), []);
	}),
	device("a sync landing keeps an open recipe and its edits", async (d) => {
		await d.enroll();
		d.cloud.snapshot = structuredClone(d.cloud.snapshot);
		d.cloud.snapshot.beans.push(bean("new", "From my phone"));
		d.cloud.version++;
		let answer;
		const asked = new Promise((resolve) => {
			d.cloud.get = async (_route, json) => {
				resolve();
				await new Promise((go) => (answer = go));
				return json({ version: d.cloud.version, snapshot: d.cloud.snapshot });
			};
		});
		const id = await d.page.evaluate(async () => {
			const { db } = await import("/src/db/db.ts");
			return (await db.Recipes.toCollection().first()).id;
		});
		await d.page.goto(`${base}/recipes/${id}`);
		const name = d.page.getByRole("textbox").first();
		await name.fill("Half typed");
		await asked;
		answer();
		await d.status("Saved to cloud");
		await d.page.waitForFunction(async () => {
			const { db } = await import("/src/db/db.ts");
			return (await db.Beans.count()) === 3;
		});
		assert.equal(await name.inputValue(), "Half typed");
	}),
	device("clearing dev data leaves the cloud alone", async (d) => {
		await d.enroll();
		await d.page.goto(`${base}/dev`);
		await d.status("Saved to cloud");
		await d.page.getByRole("button", { name: "Clear all data" }).click();
		await d.page.getByText(CODE).waitFor();
		await d.page.getByRole("button", { name: "Confirm" }).click();
		await d.page.getByText(`Your cloud journal's code: ${CODE}`).waitFor();
		assert.deepEqual(await d.counts(), { beans: 0, brews: 0 });
		await d.page.reload();
		await d.status("Cloud sync");
		await d.page.waitForTimeout(3000);
		assert.deepEqual(d.puts(), []);
		assert.ok(d.cloud.calls.includes("POST /auth/sync/logout"));
	}),
	device("a journal over the limit says so, once", async (d) => {
		await d.enroll();
		d.cloud.put = (_route, json) => json({ message: "too large" }, 413);
		await d.page.evaluate(async () => {
			const { db } = await import("/src/db/db.ts");
			await db.Beans.toCollection().modify({ rating: 3 });
		});
		await d.page.goto(`${base}/library`);
		await d.status("Saved here · journal too large for the cloud");
	}),
	device("opening asks once, an expired session recovers", async (d) => {
		await d.enroll();
		d.cloud.calls.length = 0;
		d.cloud.snapshot = structuredClone(d.cloud.snapshot);
		d.cloud.snapshot.beans.push(bean("new", "From my phone"));
		d.cloud.version++;
		await d.page.goto(`${base}/library`);
		await d.page.getByText("From my phone").first().waitFor();
		await d.status("Saved to cloud");
		assert.deepEqual(d.cloud.calls, ["GET /workspace/snapshot"]);
		d.cloud.get = (_route, json) => {
			d.cloud.get = undefined;
			return json({ message: "Session required" }, 401);
		};
		await d.page.evaluate(async () => {
			const { updateEnrollment } = await import("/src/db/sync/enrollment.ts");
			await updateEnrollment({ lastAutoSyncAt: 0 });
		});
		await d.page.reload();
		await d.status("Saved to cloud");
		assert.equal(d.cloud.calls.at(-1), "GET /workspace/snapshot");
		assert.deepEqual(d.puts(), []);
	}),
	device("enabling sync offline stays a local journal", async (d) => {
		await d.page.goto(`${base}/library`);
		await d.context.setOffline(true);
		await d.context.unrouteAll();
		await d.page.getByRole("button", { name: "Cloud sync" }).click();
		await d.page.getByRole("button", { name: "Enable sync" }).click();
		await d.page.getByText("Could not reach the cloud.").waitFor();
		await d.page.getByRole("button", { name: "Enable sync" }).waitFor();
	}),
	device("search keeps every letter", async (d) => {
		await d.enroll();
		for (const [path, label] of [
			["history", /^Search brews/],
			["library", "Search beans and brewers"],
		]) {
			await d.page.goto(`${base}/${path}`);
			const field = d.page.getByLabel(label);
			await field.pressSequentially("gujinatural", { delay: 12 });
			for (let i = 0; i < 7; i++) await field.press("ArrowLeft");
			await field.press("Space");
			assert.equal(await field.inputValue(), "guji natural");
			await d.page.waitForURL(/q=guji/);
			assert.equal(await field.inputValue(), "guji natural");
			await d.page
				.getByRole("button", { name: /^Clear/ })
				.first()
				.click();
			assert.equal(await field.inputValue(), "");
			await d.page.waitForURL((url) => !url.searchParams.has("q"));
		}
	}),
];
await Promise.all(checks);
await browser.close();
