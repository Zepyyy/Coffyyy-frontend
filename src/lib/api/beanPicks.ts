import { db } from "@/db/db";
import { getNewestBrews } from "./brews";
import { type BeanPicks, pickBeans } from "@/lib/beanPicks";
import type { BrewMethod } from "@/types/BrewTypes";

/**
 * The shelf ranked for one method: the preferred one, else the latest brew's.
 */
export async function getBeanPicks(
	preferred?: BrewMethod,
): Promise<BeanPicks & { hasBrews: boolean }> {
	const [beans, brews] = await Promise.all([
		db.Beans.toArray(),
		getNewestBrews(),
	]);
	const method = preferred ?? brews[0]?.method ?? "espresso";
	return { ...pickBeans(beans, brews, method), hasBrews: brews.length > 0 };
}
