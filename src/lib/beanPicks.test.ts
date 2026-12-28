import { describe, expect, it } from "vitest";
import type { Beans } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";
import { beanGlance, pickBeans, starsLabel } from "./beanPicks";

let brewId = 0;
function bean(id: number, overrides: Partial<Beans> = {}): Beans {
	return {
		id,
		name: `Bean ${id}`,
		status: "New",
		finished: false,
		origin: [],
		region: [],
		process: [],
		variety: [],
		flavors: [],
		...overrides,
	} as Beans;
}
function brew(
	beanId: number,
	daysAgo: number,
	overrides: Partial<Brews> = {},
): Brews {
	return {
		id: ++brewId,
		beanId,
		machineId: 1,
		method: "espresso",
		beanWeight: 18,
		brewWeight: 36,
		grindSize: 8,
		extractionTime: "28",
		date: new Date(Date.UTC(2026, 11, 27 - daysAgo)),
		...overrides,
	};
}
const names = (list: Array<{ bean: Beans }>) => list.map((p) => p.bean.id);

describe("beanGlance", () => {
	it("averages rated brews of one method only", () => {
		const glance = beanGlance(
			1,
			[
				brew(1, 1, { overallRating: 4 }),
				brew(1, 2, { overallRating: 5 }),
				brew(1, 3),
				brew(1, 0, { method: "pour-over", overallRating: 1 }),
				brew(2, 0, { overallRating: 1 }),
			],
			"espresso",
		);
		expect(glance).toMatchObject({
			brewCount: 3,
			ratedCount: 2,
			avgRating: 4.5,
			grind: 8,
			lastBrewedAt: new Date(Date.UTC(2026, 11, 26)),
		});
	});

	it("gives the espresso grind to set next, not the last one used", () => {
		expect(
			beanGlance(1, [brew(1, 1, { extractionTime: "9" })], "espresso").grind,
		).toBe(6);
	});

	it("repeats the best-rated grind elsewhere, else the latest", () => {
		const pour = (daysAgo: number, grindSize: number, overallRating?: number) =>
			brew(1, daysAgo, { method: "pour-over", grindSize, overallRating });
		expect(
			beanGlance(1, [pour(1, 25, 3), pour(5, 22, 5)], "pour-over").grind,
		).toBe(22);
		expect(beanGlance(1, [pour(5, 22), pour(1, 25)], "pour-over").grind).toBe(
			25,
		);
	});

	it("gives moka the latest grind, as its form does", () => {
		const moka = (daysAgo: number, grindSize: number, overallRating?: number) =>
			brew(1, daysAgo, { method: "moka", grindSize, overallRating });
		expect(beanGlance(1, [moka(1, 14), moka(5, 16, 5)], "moka").grind).toBe(14);
	});

	it("knows nothing about a bean never brewed this way", () => {
		expect(
			beanGlance(1, [brew(1, 1, { method: "moka" })], "espresso"),
		).toMatchObject({
			brewCount: 0,
			avgRating: null,
			grind: null,
			lastBrewedAt: null,
		});
	});
});

describe("pickBeans", () => {
	it("never picks finished or disliked beans, and shelves finished ones last", () => {
		const result = pickBeans(
			[
				bean(1, { finished: true, status: "Excellent" }),
				bean(2, { status: "Horrible" }),
				bean(3, { status: "Good" }),
			],
			[brew(1, 1, { overallRating: 5 }), brew(2, 1, { overallRating: 5 })],
			"espresso",
		);
		expect(names(result.picks)).toEqual([3]);
		expect(result.shelf.map((b) => b.id)).toEqual([3, 2, 1]);
	});

	it("doesn't recommend beans that rated badly", () => {
		const result = pickBeans(
			[bean(1), bean(2, { status: "Mid" })],
			[brew(1, 1, { overallRating: 2 })],
			"espresso",
		);
		expect(result.picks).toEqual([]);
		expect(result.shelf).toHaveLength(2);
	});

	it("trusts several good cups over a single one", () => {
		const result = pickBeans(
			[bean(1), bean(2)],
			[
				brew(1, 0, { overallRating: 5 }),
				...[1, 2, 3, 4, 5].map((day) => brew(2, day, { overallRating: 4.6 })),
			],
			"espresso",
		);
		expect(names(result.picks)).toEqual([2, 1]);
	});

	it("breaks ties by the latest brew", () => {
		const result = pickBeans(
			[bean(1, { status: "Good" }), bean(2, { status: "Good" })],
			[brew(1, 6), brew(2, 1)],
			"espresso",
		);
		expect(names(result.picks)).toEqual([2, 1]);
	});

	it("keeps a place for a bean never tried this way", () => {
		const loved = [1, 2, 3, 4].map((id) => bean(id, { status: "Excellent" }));
		const result = pickBeans(
			[...loved, bean(5)],
			loved.map((b) => brew(b.id, b.id, { overallRating: 5 })),
			"espresso",
		);
		expect(names(result.picks)).toEqual([1, 2, 5]);
		expect(result.picks[2]).toMatchObject({
			untried: true,
			reason: "Not tried as espresso yet",
		});
	});

	it("says only what was logged", () => {
		const reason = (status: Beans["status"], brews: Brews[]) =>
			pickBeans([bean(1, { status })], brews, "espresso").picks[0].reason;
		expect(
			reason("New", [
				brew(1, 1, { overallRating: 4 }),
				brew(1, 2, { overallRating: 5 }),
				brew(1, 3),
			]),
		).toBe("4.5★ over 2 shots");
		expect(reason("New", [brew(1, 1, { overallRating: 4 })])).toBe(
			"4★, one shot rated",
		);
		expect(reason("New", [brew(1, 1)])).toBe("1 shot, not rated yet");
		expect(reason("Excellent", [])).toBe(
			"You love it, not tried as espresso yet",
		);
	});

	it("formats stars without a trailing zero", () => {
		expect(starsLabel(4)).toBe("4★");
		expect(starsLabel(4.25)).toBe("4.3★");
	});
});
