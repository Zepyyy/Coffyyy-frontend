import { describe, expect, it } from "vitest";
import { type Bag, changeBags, dayKey, daysOffRoast, latestBag } from "./bags";

const now = new Date(2026, 11, 28, 9, 30);
const earlier = new Date(2026, 10, 14, 8);
const bean = (bags?: Bag[], finished = false) => ({ bags, finished });
const first = { startedAt: earlier.toISOString() };

describe("changeBags", () => {
	it("dates the first bag of an old bean from its first brew", () => {
		expect(
			changeBags(bean(), { type: "roasted", on: "2026-11-02" }, now, earlier),
		).toEqual({
			bags: [{ ...first, roastedOn: "2026-11-02" }],
			finished: false,
		});
	});

	it("leaves a cleared roast date out", () => {
		const { bags } = changeBags(
			bean([{ ...first, roastedOn: "2026-11-02" }]),
			{ type: "roasted", on: "" },
			now,
		);
		expect(bags).toEqual([first]);
	});

	it("empties a bag, and takes that back", () => {
		const empty = changeBags(bean([first]), { type: "empty" }, now);
		expect(empty).toEqual({
			bags: [{ ...first, emptiedAt: now.toISOString() }],
			finished: true,
		});
		expect(changeBags(empty, { type: "not-empty" }, now)).toEqual({
			bags: [first],
			finished: false,
		});
	});

	it("starts another bag without rewriting the earlier ones", () => {
		const empty = { ...first, emptiedAt: "2026-12-10T08:00:00.000Z" };
		const next = changeBags(bean([empty], true), { type: "new" }, now);
		expect(next).toEqual({
			bags: [empty, { startedAt: now.toISOString() }],
			finished: false,
		});
		const dated = changeBags(next, { type: "roasted", on: "2026-12-20" }, now);
		expect(dated.bags[0]).toEqual(empty);
		expect(latestBag(dated)?.roastedOn).toBe("2026-12-20");
	});
});

describe("daysOffRoast", () => {
	const roasted = (roastedOn: string) => ({ ...first, roastedOn });

	it("counts calendar days, whatever the hour", () => {
		expect(daysOffRoast(roasted("2026-12-14"), now)).toBe(14);
		expect(daysOffRoast(roasted(dayKey(now)), new Date(2026, 11, 28))).toBe(0);
		// Across the October clock change.
		expect(
			daysOffRoast(roasted("2026-10-20"), new Date(2026, 9, 30, 23, 59)),
		).toBe(10);
	});

	it("says nothing without a date, or before the roast", () => {
		expect(daysOffRoast(undefined, now)).toBeNull();
		expect(daysOffRoast(first, now)).toBeNull();
		expect(daysOffRoast(roasted("2026-12-30"), now)).toBeNull();
	});
});
