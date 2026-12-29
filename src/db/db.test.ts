import "fake-indexeddb/auto";
import { Dexie } from "dexie";
import { afterAll, describe, expect, it } from "vitest";
import {
	snapshotHash,
	upgradeSnapshot,
	type WorkspaceSnapshotV2,
} from "@/lib/api/snapshotSchema";
import { readLocalSnapshot } from "@/lib/api/workspace";
import { db } from "./db";

describe("Dexie version 12 upgrade", () => {
	afterAll(() => db.close());

	it("maps machine type to method and brew espressoWeight to brewWeight", async () => {
		db.close();
		await Dexie.delete("Coffyyy");
		const legacy = new Dexie("Coffyyy");
		legacy.version(11).stores({
			Beans:
				"++id, localId, name, flavors, roastLevel, origin, city, botanic, variety, brand, finished, dominantNote",
			Machines: "++id, localId, name",
			Brews:
				"++id, localId, bean, machine, overallRating, tasteScore, strengthScore, grindSize, date",
			Enrollment: "&id, workspaceId, paused",
		});
		await legacy.open();
		const [espresso, v60, moka] = await Promise.all(
			["Espresso", "Pour over", "moka pot"].map((type, index) =>
				legacy
					.table("Machines")
					.add({ localId: `m${index}`, name: type, type }),
			),
		);
		await legacy.table("Brews").bulkAdd([
			{ localId: "b1", machineId: espresso, espressoWeight: 36 },
			{ localId: "b2", machineId: v60, espressoWeight: 250 },
			{ localId: "b3", machineId: moka, espressoWeight: 100 },
			{ localId: "b4", machineId: undefined, espressoWeight: 40 },
			{ localId: "b5", machineId: 999, espressoWeight: 38 },
		]);
		legacy.close();

		await db.open();

		const machines = await db.Machines.orderBy("localId").toArray();
		expect(machines.map((m) => m.method)).toEqual([
			"espresso",
			"pour-over",
			"moka",
		]);
		expect(machines[0]).not.toHaveProperty("type");
		const brews = await db.Brews.orderBy("localId").toArray();
		expect(brews.map((b) => [b.method, b.brewWeight])).toEqual([
			["espresso", 36],
			["pour-over", 250],
			["moka", 100],
			["espresso", 40],
			["espresso", 38],
		]);
		expect(brews[0]).not.toHaveProperty("espressoWeight");
		expect(await db.Recipes.count()).toBe(0);
		expect(await db.Brews.where("method").equals("pour-over").count()).toBe(1);
	});
});

describe("Dexie version 14 upgrade", () => {
	afterAll(() => db.close());

	it("moves regions out of origin, locally and in the merge base", async () => {
		db.close();
		await Dexie.delete("Coffyyy");
		const legacy = new Dexie("Coffyyy");
		legacy.version(13).stores({
			Beans: "++id, localId, name",
			Machines: "++id, localId, name, method",
			Brews: "++id, localId, beanId, machineId, recipeId, method, date",
			Recipes: "++id, localId, method, beanId",
			Enrollment: "&id, workspaceId, paused",
		});
		await legacy.open();
		const bean = {
			localId: "santa-clara",
			name: "Santa Clara",
			rating: 0,
			roastLevel: 5,
			origin: ["Antigua", "Guatemala"],
			process: ["Washed"],
			variety: [],
			brand: "",
			flavors: [],
			status: "Good" as const,
			dominantNote: "Sweet" as const,
			botanic: "Arabica" as const,
			designation: "Pure Origin" as const,
			finished: false,
		};
		// A copy: Dexie writes the new key into the object it is given.
		await legacy.table("Beans").add({ ...bean });
		const baseSnapshot = {
			schemaVersion: 3,
			beans: [bean],
			machines: [],
			brews: [],
			recipes: [],
		};
		await legacy.table("Enrollment").add({
			id: "current",
			baseSnapshot,
			lastSyncedHash: "v3 hash",
			cloudVersion: 7,
		});
		legacy.close();

		await db.open();
		const [local] = await db.Beans.toArray();
		expect(local).toMatchObject({
			origin: ["Guatemala"],
			region: ["Antigua"],
		});
		// Unedited rows must still equal the merge base, or sync sees a change.
		const enrollment = await db.Enrollment.get("current");
		expect(snapshotHash(await readLocalSnapshot())).toBe(
			enrollment?.lastSyncedHash,
		);
	});
});

describe("Dexie version 15 upgrade", () => {
	afterAll(() => db.close());

	it("leaves an unedited journal equal to its merge base", async () => {
		db.close();
		await Dexie.delete("Coffyyy");
		const legacy = new Dexie("Coffyyy");
		legacy.version(14).stores({
			Beans: "++id, localId, name",
			Machines: "++id, localId, name, method",
			Brews: "++id, localId, beanId, machineId, recipeId, method, date",
			Recipes: "++id, localId, method, beanId",
			Enrollment: "&id, workspaceId, paused",
		});
		await legacy.open();
		const bean = {
			localId: "genesis",
			name: "Genesis",
			rating: 0,
			roastLevel: 5,
			origin: ["Ethiopia"],
			region: ["Yirgacheff"],
			process: ["Natural"],
			variety: [],
			brand: "",
			flavors: ["Peach"],
			status: "Good" as const,
			dominantNote: "Fruity" as const,
			botanic: "Arabica" as const,
			designation: "Pure Origin" as const,
			finished: false,
			bags: [{ startedAt: "2026-12-01T08:00:00.000Z" }],
		};
		await legacy.table("Beans").add({ ...bean });
		await legacy.table("Enrollment").add({
			id: "current",
			baseSnapshot: {
				schemaVersion: 4,
				beans: [bean],
				machines: [],
				brews: [],
				recipes: [],
			},
			lastSyncedHash: "v4 hash",
			cloudVersion: 7,
		});
		legacy.close();

		await db.open();
		expect(snapshotHash(await readLocalSnapshot())).toBe(
			(await db.Enrollment.get("current"))?.lastSyncedHash,
		);
	});
});

describe("Dexie version 13 upgrade", () => {
	afterAll(() => db.close());

	it("keeps local recipes and updates the stored merge base and hash", async () => {
		db.close();
		await Dexie.delete("Coffyyy");
		const legacy = new Dexie("Coffyyy");
		legacy.version(12).stores({
			Beans:
				"++id, localId, name, flavors, roastLevel, origin, city, botanic, variety, brand, finished, dominantNote",
			Machines: "++id, localId, name, method",
			Brews:
				"++id, localId, bean, machine, beanId, machineId, recipeId, method, overallRating, tasteScore, strengthScore, grindSize, date",
			Recipes: "++id, localId, method, beanId",
			Enrollment: "&id, workspaceId, paused",
		});
		await legacy.open();
		const recipe = {
			localId: "flat-v60",
			method: "pour-over" as const,
			name: "V60",
			beanWeight: 15,
			brewWeight: 250,
			createdAt: "2026-01-01T00:00:00.000Z",
		};
		await legacy.table("Recipes").add({
			...recipe,
			name: "Local edit",
			createdAt: new Date(recipe.createdAt),
		});
		const baseSnapshot: WorkspaceSnapshotV2 = {
			schemaVersion: 2,
			beans: [],
			machines: [],
			brews: [],
			recipes: [recipe],
		};
		await legacy.table("Enrollment").add({
			id: "current",
			baseSnapshot,
			lastSyncedHash: "v2 hash",
			cloudVersion: 7,
		});
		legacy.close();

		await db.open();
		const updatedBase = upgradeSnapshot(baseSnapshot);
		expect(updatedBase.schemaVersion).toBe(5);
		expect(await db.Enrollment.get("current")).toMatchObject({
			baseSnapshot: updatedBase,
			lastSyncedHash: snapshotHash(updatedBase),
			cloudVersion: 7,
		});
		const [localRecipe] = await db.Recipes.toArray();
		expect(localRecipe.name).toBe("Local edit");
		expect(localRecipe.pours).toBeUndefined();
	});
});
