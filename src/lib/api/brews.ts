import { BREW_METHODS } from "@/lib/brewMethods";
import { db } from "@/db/db";
import { adviseShot, type ShotAdvice } from "@/lib/espresso";
import { bestRated } from "@/lib/beanPicks";
import { newestFirst } from "@/lib/utils";
import type { BrewMethod, Brews } from "@/types/BrewTypes";
import type { Recipes } from "@/types/RecipeTypes";

/** The whole journal, newest first. One bulk read; a reverse cursor walks rows. */
export async function getNewestBrews(): Promise<Brews[]> {
	return (await db.Brews.orderBy("date").toArray()).reverse();
}

async function getBrewNameMaps() {
	const [beans, machines, recipes] = await Promise.all([
		db.Beans.toArray(),
		db.Machines.toArray(),
		db.Recipes.toArray(),
	]);

	return {
		beans: new Map(beans.map((bean) => [bean.id, bean.name])),
		machines: new Map(machines.map((machine) => [machine.id, machine.name])),
		recipes: new Map(recipes.map((recipe) => [recipe.id, recipe.name])),
	};
}

export async function getRecentBrews(limit = 5): Promise<Array<Brews>> {
	return db.Brews.orderBy("date").reverse().limit(limit).toArray();
}

/** How long a saved-but-unrated brew keeps asking for taste notes. */
const FEEDBACK_WINDOW_MS = 72 * 60 * 60 * 1000;

export async function getLatestUnratedBrew(
	excludedIds: readonly number[] = [],
): Promise<Brews | null> {
	const cutoff = Date.now() - FEEDBACK_WINDOW_MS;
	const excluded = new Set(excludedIds);
	const recent = await db.Brews.where("date")
		.aboveOrEqual(new Date(cutoff))
		.toArray();
	return (
		recent
			.reverse()
			.find(
				(b) =>
					!excluded.has(b.id) &&
					(b.tasteScore == null ||
						b.strengthScore == null ||
						b.overallRating == null),
			) ?? null
	);
}

export type GrindSettingSummary = {
	grindSize: number;
	/** Newest brew made at this setting. */
	lastBrew: Brews;
	shotCount: number;
};

/**
 * One entry per grind setting used on a bean, newest use first. With a
 * method, only that method's brews count (grind means different things
 * across methods).
 */
export async function getGrindSettingsForBean(
	beanId: number | undefined,
	method?: BrewMethod,
): Promise<GrindSettingSummary[]> {
	if (!beanId) return [];
	const brews = await getBrewsForBeanId(beanId);
	const byGrind = new Map<number, Brews[]>();
	for (const brew of brews) {
		if (brew.grindSize == null || (method && brew.method !== method)) continue;
		const list = byGrind.get(brew.grindSize) ?? [];
		list.push(brew);
		byGrind.set(brew.grindSize, list);
	}
	return [...byGrind.entries()]
		.map(([grindSize, list]) => ({
			grindSize,
			lastBrew: list[0],
			shotCount: list.length,
		}))
		.sort((a, b) => newestFirst(a.lastBrew, b.lastBrew))
		.slice(0, 6);
}

/**
 * The most recent brew of one bean (of one method, when given) — the values
 * the next brew starts from.
 */
export async function getLastBrewForBean(
	beanId: number | undefined,
	method?: BrewMethod,
): Promise<Brews | null> {
	const brews = await getBrewsForBeanId(beanId);
	return brews.find((b) => !method || b.method === method) ?? null;
}

/** What to set for the next espresso of one bean; null without a bean. */
export async function getShotAdvice(
	beanId: number | undefined,
): Promise<ShotAdvice | null> {
	if (!beanId) return null;
	const espresso = (brew: Brews) => brew.method === "espresso";
	const [own, latest] = await Promise.all([
		getBrewsForBeanId(beanId),
		db.Brews.orderBy("date").reverse().filter(espresso).first(),
	]);
	return adviseShot(own.filter(espresso), latest);
}

export type BrewFormStart = {
	brewers: Partial<Record<BrewMethod, number>>;
	machineId: number | null;
	method: BrewMethod;
	beanId: number | null;
	/** Recipe to follow; null when missing or unusable for the bean. */
	recipe: Recipes | null;
};

/**
 * Where the brew log form starts, from its deep-link params (`?bean=`,
 * `?recipe=`). A recipe picks a Brewer of its method and, when bean-tied,
 * its bean. An explicit bean wins over a recipe tied to another bean.
 */
export interface BrewEntry {
	beanParam?: number;
	recipeParam?: number;
	methodParam?: BrewMethod;
	brewerParam?: number;
	preferredBrewers?: Partial<Record<BrewMethod, string>>;
}
export async function getBrewFormStart({
	beanParam,
	recipeParam,
	methodParam,
	brewerParam,
	preferredBrewers,
}: BrewEntry = {}): Promise<BrewFormStart> {
	const [bean, requestedRecipe, machines, history] = await Promise.all([
		beanParam ? db.Beans.get(beanParam) : undefined,
		recipeParam ? db.Recipes.get(recipeParam) : undefined,
		db.Machines.toArray(),
		getNewestBrews(),
	]);
	const recipe =
		requestedRecipe &&
		(!bean ||
			requestedRecipe.beanId == null ||
			requestedRecipe.beanId === bean.id)
			? requestedRecipe
			: null;
	const machinesById = new Map(
		machines.map((machine) => [machine.id, machine]),
	);
	const brewers: BrewFormStart["brewers"] = {};
	for (const brew of history) {
		if (
			brew.machineId != null &&
			machinesById.get(brew.machineId)?.method === brew.method
		) {
			brewers[brew.method] ??= brew.machineId;
		}
	}
	for (const method of BREW_METHODS) {
		const preferred = machines.find(
			(m) =>
				m.method === method &&
				m.localId &&
				m.localId === preferredBrewers?.[method],
		);
		if (preferred) {
			brewers[method] = preferred.id;
		} else if (brewers[method] == null) {
			const compatible = machines.filter(
				(machine) => machine.method === method,
			);
			if (compatible.length === 1) brewers[method] = compatible[0].id;
		}
	}
	const method =
		recipe?.method ??
		methodParam ??
		history[0]?.method ??
		machines[0]?.method ??
		"espresso";
	const machineId =
		brewerParam != null && machinesById.get(brewerParam)?.method === method
			? brewerParam
			: (brewers[method] ?? null);

	// Without a deep link, the bean last brewed: most mornings it's the same bag,
	// and the form shows it as a summary row that's one tap to change.
	let beanId = bean?.id ?? recipe?.beanId ?? null;
	if (beanId == null && beanParam == null && recipeParam == null) {
		const last = history[0];
		if (last?.beanId != null && (await db.Beans.get(last.beanId)))
			beanId = last.beanId;
	}
	return {
		brewers,
		machineId,
		method,
		beanId,
		recipe,
	};
}

export async function getBrewsForHistoryView(
	search: string,
	minRating: number | null,
): Promise<Brews[]> {
	// Not by the date index: it would hide a brew whose date is damaged.
	let list = (await db.Brews.toArray()).sort(newestFirst);
	const q = search.trim().toLowerCase();
	if (q) {
		const names = await getBrewNameMaps();
		list = list.filter((brew) => {
			const beanName =
				brew.beanId != null ? names.beans.get(brew.beanId)?.toLowerCase() : "";
			const machineName =
				brew.machineId != null
					? names.machines.get(brew.machineId)?.toLowerCase()
					: "";
			return (
				Boolean(brew.notes?.toLowerCase().includes(q)) ||
				Boolean(
					brew.recipeId != null &&
						names.recipes.get(brew.recipeId)?.toLowerCase().includes(q),
				) ||
				Boolean(beanName?.includes(q)) ||
				Boolean(machineName?.includes(q))
			);
		});
	}
	if (minRating !== null) {
		list = list.filter((b) => (b.overallRating ?? 0) >= minRating);
	}
	return list;
}

export async function getBrewsForBeanId(
	beanId: number | undefined,
): Promise<Brews[]> {
	if (!beanId) return [];
	const brews = await db.Brews.where("beanId").equals(beanId).toArray();
	return brews.sort(newestFirst);
}

/** Highest-rated pour-over for this bean, using recency to break ties. */
export async function getPourOverSetupBrew(
	beanId: number | undefined,
): Promise<Brews | null> {
	const brews = await getBrewsForBeanId(beanId);
	return bestRated(brews.filter((brew) => brew.method === "pour-over"));
}
