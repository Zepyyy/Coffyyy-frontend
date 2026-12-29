import { describe, expect, it } from "vitest";
import type { Beans } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";
import { buildJournalStats } from "./journalStats";

const bean = (id: number, facts: Partial<Beans> = {}) =>
	({
		id,
		name: `Bean ${id}`,
		origin: [],
		region: [],
		process: [],
		status: "New",
		brand: "",
		dominantNote: "",
		...facts,
	}) as unknown as Beans;

let id = 0;
/** Each brew is a day after the one before. */
const brew = (
	beanId: number | undefined,
	overallRating?: number,
	facts: Partial<Brews> = {},
) =>
	({
		id: ++id,
		beanId,
		date: new Date(2026, 0, id),
		overallRating,
		method: "espresso",
		beanWeight: 18,
		brewWeight: 40,
		grindSize: 8,
		...facts,
	}) as Brews;

const stats = (beans: Beans[], brews: Brews[]) => {
	const built = buildJournalStats(beans, brews);
	if (!built) throw new Error("no stats");
	return built;
};

describe("buildJournalStats", () => {
	it("has nothing to say without brews", () => {
		expect(buildJournalStats([bean(1, { status: "Good" })], [])).toBeNull();
	});

	it("reads dates stored as text, and brews of deleted beans", () => {
		const { cups, since, dialIns } = stats(
			[bean(1)],
			[
				brew(1, 4, { date: "2026-03-02T10:00:00Z" as unknown as Date }),
				brew(99, 4, { date: new Date("2026-03-01T10:00:00Z") }),
				brew(undefined, 4),
			],
		);
		expect(cups).toBe(3);
		expect(since).toBeInstanceOf(Date);
		expect(dialIns).toHaveLength(1);
	});

	it("lists cups without a rating, most first", () => {
		const { unrated } = stats(
			[bean(1), bean(2), bean(3)],
			[brew(1), brew(2), brew(2), brew(3, 4)],
		);
		expect(unrated.map(({ bean, cups }) => [bean.id, cups])).toEqual([
			[2, 2],
			[1, 1],
		]);
	});

	it("compares the last ten rated cups once five came before", () => {
		const early = Array.from({ length: 5 }, () => brew(1, 2));
		const late = Array.from({ length: 9 }, () => brew(1, 4));
		expect(stats([bean(1)], [...early, ...late]).trend).toBeNull();
		expect(stats([bean(1)], [...early, ...late, brew(1), brew(1, 4)]).trend) //
			.toEqual({ recent: 4, before: 2 });
	});
});

describe("taste", () => {
	const shelf = [
		bean(1, { origin: ["Ethiopia"], brand: "Barn", status: "Good" }),
		bean(2, { origin: ["ethiopia "], brand: "Barn", status: "Excellent" }),
		bean(3, { origin: ["Brazil"], brand: "Barn", status: "Mid" }),
		bean(4, { origin: ["Peru"], brand: "Other" }),
	];

	it("groups by country, whatever the case, and keeps single coffees apart", () => {
		const { taste } = stats(shelf, [brew(4)]);
		// Bean 4 has no verdict and no rated cup.
		expect(taste.coffees).toBe(3);
		expect(taste.countries).toEqual(["Ethiopia"]);
		const [country] = taste.traits;
		expect(country).toMatchObject({ id: "country", once: ["Brazil"] });
		expect(country.groups).toHaveLength(1);
		expect(country.groups[0]).toMatchObject({ average: 4.5 });
		expect(country.groups[0].coffees.map(({ bean }) => bean.id)).toEqual([
			2, 1,
		]);
	});

	it("lets a verdict outweigh cups that went wrong", () => {
		const beans = [
			bean(1, { origin: ["Ethiopia"], status: "Excellent" }),
			bean(2, { origin: ["Ethiopia"], status: "Good" }),
			bean(3, { origin: ["Ethiopia"] }),
		];
		const failed = Array.from({ length: 9 }, () => brew(1, 1));
		const { taste } = stats(beans, [...failed, brew(3, 3), brew(3, 3)]);
		expect(
			taste.traits[0].groups[0].coffees.map(({ liking }) => liking),
		).toEqual([5, 4, 3]);
		expect(taste.byCups.map(({ id }) => id)).toEqual([3]);
	});

	it("names the roaster of most coffees, not of half", () => {
		expect(stats(shelf, [brew(1)]).taste.mainRoaster).toBe("Barn");
		const mixed = [1, 2, 3, 4].map((n) =>
			bean(n, { brand: n > 2 ? "A" : "B", status: "Good" }),
		);
		expect(stats(mixed, [brew(1)]).taste.mainRoaster).toBeNull();
	});

	it("points out a process liked clearly more than any country", () => {
		const beans = [1, 2, 3, 4].map((n) =>
			bean(n, {
				origin: ["Colombia"],
				process: n > 2 ? ["Thermal shock"] : ["Washed"],
				status: n > 2 ? "Excellent" : "Mid",
			}),
		);
		const { process } = stats(beans, [brew(1)]).taste;
		expect(process).toMatchObject({ name: "Thermal shock", average: 5 });
		const even = beans.map((b) => ({ ...b, status: "Good" as const }));
		expect(stats(even, [brew(1)]).taste.process).toBeNull();
	});

	it("does not call a disliked country a favourite", () => {
		const poor = [1, 2].map((n) =>
			bean(n, { origin: ["Peru"], dominantNote: "Sour", status: "Mid" }),
		);
		const { taste } = stats(poor, [brew(1)]);
		expect(taste.countries).toEqual([]);
		expect(taste.avoid).toMatchObject({ name: "Sour", average: 2.5 });
	});
});

describe("dialing in", () => {
	it("counts cups and coffee up to the first 4★, per method", () => {
		const { dialIns } = stats(
			[bean(1)],
			[
				brew(1, 3),
				brew(1),
				brew(1, 5),
				brew(1, 4, { method: "pour-over", beanWeight: 15 }),
			],
		);
		expect(dialIns.map((d) => [d.method, d.firstGood, d.gramsToGood])).toEqual([
			["pour-over", 1, 15],
			["espresso", 3, 54],
		]);
	});

	it("does not add up cups that were never weighed", () => {
		const [dialIn] = stats(
			[bean(1)],
			[
				brew(1, 3, { method: "moka", beanWeight: 0 }),
				brew(1, 5, { method: "moka", beanWeight: 20 }),
			],
		).dialIns;
		expect(dialIn).toMatchObject({ firstGood: 2, gramsToGood: null });
	});

	it("says what to change only while the last shot isn't good", () => {
		const fast = { extractionTime: "10" };
		const next = (facts: Partial<Beans>, ...brews: Brews[]) =>
			stats([bean(1, facts)], brews).dialIns[0].next;
		expect(next({}, brew(1, 2, fast))).toMatch(/^Go finer/);
		expect(next({ finished: true }, brew(1, 2, fast))).toBeNull();
		expect(next({}, brew(1, 2, fast), brew(1, 5, fast))).toBeNull();
	});

	it("asks to rethink a bean that was written off and then got good", () => {
		const rethink = (status: Beans["status"], ...brews: Brews[]) =>
			stats([bean(1, { status })], brews).dialIns.some((d) => d.rethink);
		expect(rethink("Mid", brew(1, 2), brew(1, 5), brew(1))).toBe(true);
		expect(rethink("Mid", brew(1, 5), brew(1, 2))).toBe(false);
		expect(rethink("Good", brew(1, 5))).toBe(false);
	});

	it("needs three coffees to say what is usual", () => {
		const beans = [bean(1), bean(2), bean(3)];
		const two = [brew(1, 4), brew(2, 3), brew(2, 4)];
		expect(stats(beans, two).usualCups).toBeNull();
		expect(stats(beans, [...two, brew(3, 2), brew(3, 5)]).usualCups).toBe(2);
	});
});

describe("good cups", () => {
	const shot = (rating: number | undefined, extractionTime: string) =>
		brew(1, rating, { extractionTime });

	it("needs three good timed shots", () => {
		expect(
			stats([bean(1)], [shot(4, "25"), shot(4, "28"), shot(5, "")]).timing,
		).toBeNull();
	});

	it("finds where the good shots ran, and what fell inside and outside", () => {
		const { timing } = stats(
			[bean(1)],
			[
				...[shot(4, "25"), shot(5, "28"), shot(4, "0:31")],
				...[shot(3, "27"), shot(1, "10"), shot(2, "15"), shot(2, "50")],
				shot(undefined, "12"),
				brew(1, 5, { method: "pour-over", extractionTime: "3:00" }),
			],
		);
		expect(timing).toMatchObject({
			good: { min: 25, max: 31, count: 3 },
			weaker: 1,
			quicker: { count: 2, average: 1.5 },
			longer: null,
		});
		expect(timing?.shots).toHaveLength(7);
	});

	it("names a grind only when it leads over two cups or more", () => {
		const pour = (rating: number, grindSize: number) =>
			brew(1, rating, { method: "pour-over", grindSize });
		const best = (...brews: Brews[]) =>
			stats([bean(1)], brews).grinds[0]?.best?.grind;
		expect(best(pour(5, 22), pour(4, 22), pour(3, 23), pour(3, 23))).toBe(22);
		expect(best(pour(5, 20), pour(4, 22), pour(4, 22))).toBe(22);
		expect(best(pour(4, 22), pour(4, 22), pour(4, 23), pour(4, 23))) //
			.toBeUndefined();
		expect(best(pour(5, 22), pour(5, 22))).toBeUndefined();
		// 4.3 against 4.25 is luck.
		expect(
			best(
				...[pour(4, 22), pour(4, 22), pour(5, 22)],
				...[pour(4, 23), pour(4, 23), pour(4, 23), pour(5, 23)],
			),
		).toBeUndefined();
	});
});
