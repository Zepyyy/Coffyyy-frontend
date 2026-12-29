import { describe, expect, it } from "vitest";
import type { Beans } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";
import { buildRecap, recapSeason } from "./recap";

const bean = (id: number, origin: string[], status: Beans["status"] = "New") =>
	({ id, name: `Bean ${id}`, origin, region: [], status }) as unknown as Beans;

let id = 0;
const brew = (
	beanId: number | undefined,
	date: Date,
	overallRating?: number,
	method: Brews["method"] = "espresso",
) =>
	({
		id: ++id,
		beanId,
		date,
		overallRating,
		method,
		beanWeight: method === "espresso" ? 18 : 15,
	}) as Brews;

const beans = [
	bean(1, ["Guatemala"], "Good"),
	bean(2, ["Ethiopia"], "Good"),
	bean(3, ["Ethiopia", "Brazil"]),
];

describe("buildRecap", () => {
	it("has nothing to say about a year without brews", () => {
		expect(buildRecap(2026, beans, [])).toBeNull();
		expect(
			buildRecap(2026, beans, [brew(1, new Date(2025, 11, 31, 23, 59))]),
		).toBeNull();
	});

	it("keeps to its own year, by the local calendar", () => {
		const recap = buildRecap(2026, beans, [
			brew(1, new Date(2025, 11, 31, 23, 59), 1),
			brew(1, new Date(2026, 0, 1, 0, 1), 4),
			brew(2, new Date(2026, 11, 31, 23, 59), 5, "pour-over"),
			brew(2, new Date(2027, 0, 1), 1),
		]);
		expect(recap).toMatchObject({
			years: [2025, 2026, 2027],
			cups: 2,
			coffees: 2,
			grams: 33,
			allWeighed: true,
			best: { rating: 5 },
		});
		expect(recap?.months).toHaveLength(12);
		expect(recap?.months[5]).toEqual({ month: 5, brews: [], average: null });
	});

	it("needs two rated cups to name a favourite or a hard coffee", () => {
		const recap = buildRecap(2026, beans, [
			brew(1, new Date(2026, 9, 3), 4),
			brew(1, new Date(2026, 9, 4), 4),
			brew(2, new Date(2026, 9, 5), 5),
			brew(3, new Date(2026, 9, 6), 1),
			brew(3, new Date(2026, 9, 7)),
		]);
		expect(recap?.favourite).toMatchObject({
			bean: { id: 1 },
			rated: 2,
			average: 4,
		});
		expect(recap?.hardest).toBeNull();
	});

	it("names the hardest coffee only when its cups were below fine", () => {
		const cups = (rating: number) => [
			brew(1, new Date(2026, 9, 3), 5),
			brew(1, new Date(2026, 9, 4), 5),
			brew(2, new Date(2026, 9, 5), rating),
			brew(2, new Date(2026, 9, 6), rating),
		];
		expect(buildRecap(2026, beans, cups(3))?.hardest).toBeNull();
		expect(buildRecap(2026, beans, cups(2))?.hardest?.bean.id).toBe(2);
	});

	it("puts the best cups first in a month and unrated ones last", () => {
		const recap = buildRecap(2026, beans, [
			brew(1, new Date(2026, 9, 1)),
			brew(1, new Date(2026, 9, 2), 2),
			brew(1, new Date(2026, 9, 3), 5),
		]);
		expect(
			recap?.months[0].brews.map(({ overallRating }) => overallRating),
		).toEqual([5, 2, undefined]);
		expect(recap?.months[0].average).toBe(3.5);
	});

	it("counts a blend for each of its countries, and survives deleted beans", () => {
		const recap = buildRecap(2026, beans, [
			brew(2, new Date(2026, 9, 1)),
			brew(3, new Date(2026, 9, 2)),
			brew(99, new Date(2026, 9, 3)),
			brew(undefined, new Date(2026, 9, 4)),
		]);
		expect(recap?.countries).toEqual([
			{ name: "Ethiopia", cups: 2 },
			{ name: "Brazil", cups: 1 },
		]);
		expect(recap?.cups).toBe(4);
		expect(recap?.best).toBeNull();
	});

	it("mentions a weekday only when it stands out", () => {
		const week = (day: number) => brew(1, new Date(2026, 9, 4 + day));
		const even = Array.from({ length: 14 }, (_, day) => week(day));
		expect(buildRecap(2026, beans, even)?.weekday).toBeNull();
		const sundays = Array.from({ length: 10 }, (_, n) => week((n % 3) * 7));
		expect(buildRecap(2026, beans, sundays)?.weekday).toEqual({
			day: 0,
			cups: 10,
		});
	});
});

it("offers the recap in December and January", () => {
	expect(recapSeason(new Date(2026, 11, 1))).toBe(2026);
	expect(recapSeason(new Date(2027, 0, 31))).toBe(2026);
	expect(recapSeason(new Date(2027, 1, 1))).toBeNull();
});
