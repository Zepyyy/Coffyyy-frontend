// Beans, brewer, recipe and brews both verify scripts start from.
export const BASE = process.env.BASE_URL ?? "http://127.0.0.1:5183";
export async function seed(page) {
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
		await db.Beans.put(bean);
		await db.Machines.put({
			id: 201,
			localId: "ux-brewer",
			name: "Kitchen",
			method: "espresso",
			brand: "Test",
			model: "One",
		});
		await db.Recipes.put({
			id: 301,
			localId: "ux-recipe",
			name: "Morning target",
			method: "espresso",
			beanId: 101,
			beanWeight: 18,
			brewWeight: 36,
			createdAt: new Date(),
		});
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
		]);
	});
}
