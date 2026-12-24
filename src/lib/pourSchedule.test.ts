import { describe, expect, it } from "vitest";
import {
	pourScheduleError,
	pourGuide,
	pourProgress,
	scaledPours,
	V60_STARTER_POURS,
} from "./pourSchedule";

describe("V60 pour schedules", () => {
	it("scales cumulative targets and ends at exactly the planned water", () => {
		expect(scaledPours(V60_STARTER_POURS, 300)).toEqual([
			{ atSeconds: 0, grams: 75 },
			{ atSeconds: 45, grams: 150 },
			{ atSeconds: 75, grams: 225 },
			{ atSeconds: 105, grams: 300 },
		]);
		expect(
			scaledPours(V60_STARTER_POURS, 243.5).map((pour) => pour.grams),
		).toEqual([61, 122, 183, 243.5]);
	});

	it("allows flat recipes and validates staged schedules", () => {
		expect(pourScheduleError(undefined, "pour-over")).toBeUndefined();
		expect(pourScheduleError(V60_STARTER_POURS, "pour-over")).toBeUndefined();
		expect(pourScheduleError(V60_STARTER_POURS, "espresso")).toBeDefined();
		expect(pourScheduleError([], "pour-over")).toBeDefined();
		expect(
			pourScheduleError(V60_STARTER_POURS.slice(0, -1), "pour-over"),
		).toBeDefined();
		expect(
			pourScheduleError([{ atSeconds: 45, fraction: 1 }], "pour-over"),
		).toBeDefined();
		expect(
			pourScheduleError(
				[
					{ atSeconds: 0, fraction: 0.5 },
					{ atSeconds: 45, fraction: 0.25 },
					{ atSeconds: 75, fraction: 1 },
				],
				"pour-over",
			),
		).toBeDefined();
		expect(
			pourScheduleError(
				[
					{ atSeconds: 0, fraction: 0.25 },
					{ atSeconds: 45, fraction: 0.5 },
					{ atSeconds: 30, fraction: 1 },
				],
				"pour-over",
			),
		).toBeDefined();
	});
});

describe("hands-free pour guide", () => {
	it("splits 220g and advances on the cue, including a late return", () => {
		const guide = pourGuide(220);
		expect(guide.steps).toEqual([
			{ atSeconds: 0, grams: 75 },
			{ atSeconds: 60, grams: 150 },
			{ atSeconds: 120, grams: 220 },
		]);
		expect(pourProgress(guide, 59)).toMatchObject({
			index: 0,
			add: 75,
			nextIn: 1,
			remaining: 121,
		});
		expect(pourProgress(guide, 60)).toMatchObject({
			index: 1,
			add: 75,
			nextIn: 60,
		});
		expect(pourProgress(guide, 145)).toMatchObject({
			index: 2,
			add: 70,
			nextIn: null,
			remaining: 35,
		});
		expect(pourProgress(guide, 200).remaining).toBe(0);
	});
	it("does not overshoot a small recorded volume on repeat", () => {
		for (const water of [0.1, 0.2, 8, 10, 15, 20, 120, 220.5]) {
			const { steps } = pourGuide(water);
			expect(steps.at(-1)?.grams).toEqual(water);
			expect(steps.every((p, i) => p.grams > (steps[i - 1]?.grams ?? 0))).toBe(
				true,
			);
		}
	});

	it("uses saved cues, scaled water and the recipe's finish time", () => {
		const guide = pourGuide(
			301.5,
			[
				{ atSeconds: 0, fraction: 0.3 },
				{ atSeconds: 48, fraction: 1 },
			],
			160,
		);
		expect(pourProgress(guide, 48)).toMatchObject({
			add: 211.5,
			remaining: 112,
		});
		expect(
			pourGuide(200, undefined, 150).steps.map((p) => p.atSeconds),
		).toEqual([0, 50, 100]);
		expect(
			pourGuide(
				200,
				[
					{ atSeconds: 0, fraction: 0.5 },
					{ atSeconds: 210, fraction: 1 },
				],
				120,
			).duration,
		).toBe(270);
	});
});
