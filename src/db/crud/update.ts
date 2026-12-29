import { type BagChange, changeBags } from "@/lib/bags";
import { pourScheduleError } from "@/lib/pourSchedule";
import type { Beans } from "@/types/BeanTypes";
import type { BrewChanges, Brews } from "@/types/BrewTypes";
import type { Machines } from "@/types/MachineTypes";
import type { RecipeChanges } from "@/types/RecipeTypes";
import { db } from "../db";

async function updateBeanById(bean: Partial<Beans>, id: number) {
	return db.Beans.update(id, bean);
}

/** Corrects a bean's details. Returns the reason when it can't. */
async function editBean(
	changes: Partial<Beans>,
	id: number,
): Promise<Error | null> {
	try {
		return await db.transaction("rw", db.Beans, async () => {
			if (!(await db.Beans.get(id)))
				return new Error("This bean is no longer in your library.");
			if (changes.name !== undefined) {
				const taken = await db.Beans.where("name").equals(changes.name).first();
				if (taken && taken.id !== id)
					return new Error(`Another bean is already called ${changes.name}.`);
			}
			await db.Beans.update(id, changes);
			return null;
		});
	} catch (error) {
		return error instanceof Error ? error : new Error(String(error));
	}
}

/** Roast date, empty, or another bag. Returns 0 when the bean is gone. */
async function changeBeanBags(change: BagChange, id: number) {
	return db.transaction("rw", [db.Beans, db.Brews], async () => {
		const bean = await db.Beans.get(id);
		if (!bean) return 0;
		const brews = await db.Brews.where("beanId").equals(id).toArray();
		const times = brews
			.map((brew) => +new Date(brew.date))
			.filter(Number.isFinite);
		const now = new Date();
		const since = new Date(Math.min(+now, ...times));
		await db.Beans.update(id, changeBags(bean, change, now, since));
		return 1;
	});
}

/** Method is immutable and recipe links go through linkBrewToRecipe. */
async function updateBrewById(brew: BrewChanges, id: number) {
	return db.Brews.update(id, brew);
}

/**
 * Updates a brew held on screen. A sync can replace local rows and their keys
 * meanwhile, so the stable ID decides and the key is only a fallback.
 */
async function updateHeldBrew(
	changes: BrewChanges,
	held: Pick<Brews, "id" | "localId">,
) {
	return db.transaction("rw", db.Brews, async () => {
		const current = held.localId
			? await db.Brews.where("localId").equals(held.localId).first()
			: undefined;
		return updateBrewById(changes, current?.id ?? held.id);
	});
}

/** A Brewer's method is locked once it has brews; changing it then throws. */
async function updateMachineById(machine: Partial<Machines>, id: number) {
	return db.transaction("rw", [db.Machines, db.Brews], async () => {
		const current = await db.Machines.get(id);
		if (
			current &&
			machine.method !== undefined &&
			machine.method !== current.method &&
			(await db.Brews.where("machineId").equals(id).count()) > 0
		)
			throw new Error("A brewer's method is locked once it has brews");
		return db.Machines.update(id, machine);
	});
}

/** Edits never rewrite linked brews. Method is immutable. */
async function updateRecipeById(recipe: RecipeChanges, id: number) {
	if (recipe.name !== undefined && !recipe.name.trim())
		throw new Error("Give the recipe a name");
	return db.transaction("rw", [db.Recipes, db.Beans], async () => {
		if (recipe.beanId !== undefined && !(await db.Beans.get(recipe.beanId)))
			throw new Error("Bean not found");
		if (recipe.pours !== undefined) {
			const current = await db.Recipes.get(id);
			if (!current) return 0;
			const scheduleError = pourScheduleError(recipe.pours, current.method);
			if (scheduleError) throw new Error(scheduleError);
		}
		return db.Recipes.update(id, {
			...recipe,
			...(recipe.name !== undefined && { name: recipe.name.trim() }),
		});
	});
}

/**
 * Links a brew to the recipe it followed, or unlinks it with `undefined`.
 * The recipe must share the brew's method.
 */
async function linkBrewToRecipe(brewId: number, recipeId: number | undefined) {
	return db.transaction("rw", [db.Brews, db.Recipes], async () => {
		const brew = await db.Brews.get(brewId);
		if (!brew) throw new Error("Brew not found");
		if (recipeId !== undefined) {
			const recipe = await db.Recipes.get(recipeId);
			if (!recipe) throw new Error("Recipe not found");
			if (recipe.method !== brew.method)
				throw new Error("Recipe is for a different brew method");
		}
		return db.Brews.update(brewId, { recipeId });
	});
}

export {
	changeBeanBags,
	editBean,
	linkBrewToRecipe,
	updateBeanById,
	updateBrewById,
	updateHeldBrew,
	updateMachineById,
	updateRecipeById,
};
