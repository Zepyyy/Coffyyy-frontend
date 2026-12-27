import { describe, expect, it } from "vitest";
import {
	nearestOption,
	STRENGTH_OPTIONS,
	TASTE_OPTIONS,
	tasteDirection,
} from "./tastingScale";

const taste = (score: number | null | undefined) =>
	nearestOption(TASTE_OPTIONS, score)?.label;
const strength = (score: number | null | undefined) =>
	nearestOption(STRENGTH_OPTIONS, score)?.label;

describe("nearestOption", () => {
	it("maps every option to itself", () => {
		for (const options of [TASTE_OPTIONS, STRENGTH_OPTIONS])
			for (const option of options)
				expect(nearestOption(options, option.value)).toBe(option);
	});

	it("reads old in-between scores as the nearest word, milder on a tie", () => {
		expect([-5, -3, -1, 1, 3, 5].map(taste)).toEqual([
			"Very sour",
			"Sour",
			"Balanced",
			"Balanced",
			"Bitter",
			"Very bitter",
		]);
		expect([-5, -3, -1, 1, 3, 5].map(strength)).toEqual([
			"Watery",
			"Watery",
			"Right",
			"Right",
			"Heavy",
			"Heavy",
		]);
	});

	it("leaves an unknown score unknown", () => {
		expect(taste(null)).toBeUndefined();
		expect(taste(undefined)).toBeUndefined();
		expect(taste(Number.NaN)).toBeUndefined();
	});
});

describe("tasteDirection", () => {
	it("points sour finer and bitter coarser, by how far off it was", () => {
		expect(tasteDirection(-4, "pour-over")).toMatch(/clearly finer/);
		expect(tasteDirection(-2, "moka")).toMatch(/a little finer/);
		expect(tasteDirection(2, "pour-over")).toMatch(/a little coarser/);
		expect(tasteDirection(4, "moka")).toMatch(/clearly coarser/);
		expect(tasteDirection(0, "pour-over")).toMatch(/Keep/);
	});

	it("says nothing for espresso or an untasted cup", () => {
		expect(tasteDirection(-4, "espresso")).toBeNull();
		expect(tasteDirection(null, "pour-over")).toBeNull();
	});
});
