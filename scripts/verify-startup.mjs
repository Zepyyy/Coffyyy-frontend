import { chromium } from "playwright";

const browser = await chromium.launch();
const base = process.env.BASE_URL ?? "http://127.0.0.1:5183";
try {
	for (const blocked of ["localStorage", "indexedDB", "script"]) {
		const page = await browser.newPage();
		if (blocked === "script") {
			await page.route("**/src/main.tsx", (route) => route.abort());
		} else {
			await page.addInitScript((key) => {
				Object.defineProperty(window, key, {
					get() {
						throw new DOMException("Storage blocked", "SecurityError");
					},
				});
			}, blocked);
		}
		await page.goto(base);
		if (blocked === "localStorage") {
			await page
				.getByRole("button", { name: "Toggle theme" })
				.click({ timeout: 5000 });
			await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 3000 });
		} else {
			await page.getByText("Reload Coffyyy").waitFor({ timeout: 10000 });
		}
		console.log(`Startup with blocked ${blocked} passed`);
		await page.close();
	}
} finally {
	await browser.close();
}
