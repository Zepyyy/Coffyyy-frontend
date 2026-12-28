import { db } from "@/db/db";
import { buildRecap, type Recap } from "@/lib/recap";

export async function getRecap(year: number): Promise<Recap | null> {
	const [beans, brews] = await Promise.all([
		db.Beans.toArray(),
		db.Brews.toArray(),
	]);
	return buildRecap(year, beans, brews);
}

/** Cups brewed in `year`, without reading them. */
export async function countCupsIn(year: number): Promise<number> {
	return db.Brews.where("date")
		.between(new Date(year, 0, 1), new Date(year + 1, 0, 1))
		.count();
}
