/**
 * The bags bought of one bean, oldest first. Buying it again adds a bag, so its
 * brews, recipes and verdict stay in one place. Pure functions over the bean.
 */
import type { SnapshotBean } from "@/types/BeanTypes";

export type Bag = NonNullable<SnapshotBean["bags"]>[number];
type Bagged = Pick<SnapshotBean, "finished"> & { bags?: Bag[] };

const DAY = 86_400_000;

/** The latest bag, empty or not. Undefined for beans from before bags. */
export function latestBag(bean: Pick<Bagged, "bags">): Bag | undefined {
	return bean.bags?.at(-1);
}

/** Every bag; a bean from before bags has had one since `since`. */
function bagsOf(bean: Bagged, since: Date): Bag[] {
	return bean.bags?.length ? bean.bags : [{ startedAt: since.toISOString() }];
}

function changeLatest(bags: Bag[], change: Partial<Bag>): Bag[] {
	return bags.map((bag, index) => {
		if (index < bags.length - 1) return bag;
		// A cleared date is left out, as the snapshot does.
		return Object.fromEntries(
			Object.entries({ ...bag, ...change }).filter(([, value]) => value),
		) as Bag;
	});
}

export type BagChange =
	| { type: "roasted"; on: string }
	| { type: "empty" }
	| { type: "not-empty" }
	| { type: "new"; roastedOn?: string };

/** The bean's bags after `change`. `since` dates the first bag of an old bean. */
export function changeBags(
	bean: Bagged,
	change: BagChange,
	now: Date,
	since: Date = now,
): Required<Bagged> {
	const bags = bagsOf(bean, since);
	const at = now.toISOString();
	switch (change.type) {
		case "roasted":
			return {
				bags: changeLatest(bags, { roastedOn: change.on }),
				finished: bean.finished,
			};
		case "empty":
			return { bags: changeLatest(bags, { emptiedAt: at }), finished: true };
		case "not-empty":
			return {
				bags: changeLatest(bags, { emptiedAt: undefined }),
				finished: false,
			};
		case "new":
			return {
				bags: [
					...changeLatest(bags, {
						emptiedAt: bags.at(-1)?.emptiedAt ?? at,
					}),
					{
						startedAt: at,
						...(change.roastedOn && { roastedOn: change.roastedOn }),
					},
				],
				finished: false,
			};
	}
}

/** A Date as the local calendar day, "2026-12-28". */
export function dayKey(date: Date): string {
	return [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, "0"),
		String(date.getDate()).padStart(2, "0"),
	].join("-");
}

/** The local day a date input means; `new Date(text)` would read it as UTC. */
export function fromDayKey(day: string): Date {
	const [year, month, date] = day.split("-").map(Number);
	return new Date(year, month - 1, date);
}

/** Whole days between the roast and `at`. Null without a date, or before it. */
export function daysOffRoast(bag: Bag | undefined, at: Date): number | null {
	if (!bag?.roastedOn) return null;
	const day = new Date(at.getFullYear(), at.getMonth(), at.getDate());
	const days = Math.round((+day - +fromDayKey(bag.roastedOn)) / DAY);
	return days >= 0 ? days : null;
}
