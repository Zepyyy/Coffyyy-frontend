import { describe, expect, it } from "vitest";
import type { Brews } from "@/types/BrewTypes";
import { adviseShot, flowFromPace, shotPace } from "./espresso";

let id = 0;
/** A shot `daysAgo`, 18 g → 36 g at grind 8 unless told otherwise. */
function shot(daysAgo: number, overrides: Partial<Brews> = {}): Brews {
	return {
		id: ++id,
		beanId: 1,
		machineId: 1,
		method: "espresso",
		beanWeight: 18,
		brewWeight: 36,
		grindSize: 8,
		date: new Date(Date.UTC(2026, 11, 27 - daysAgo)),
		...overrides,
	};
}

describe("shotPace", () => {
	it("reads the clock at a normal ratio", () => {
		expect(shotPace(9, 18, 36)).toBe("fast");
		expect(shotPace(28, 18, 36)).toBe("good");
		expect(shotPace(28, 18, 27)).toBe("good");
		expect(shotPace(50, 18, 36)).toBe("slow");
	});

	it("sees a choked shot behind a good time, and a flood behind a long one", () => {
		expect(shotPace(28, 18, 15)).toBe("slow");
		expect(shotPace(28, 18, 65)).toBe("fast");
	});

	it("says nothing about an untimed shot", () => {
		expect(shotPace(null, 18, 36)).toBeNull();
		expect(shotPace(0, 18, 36)).toBeNull();
		expect(flowFromPace(null)).toBeNull();
		expect(flowFromPace("good")).toBeNull();
		expect(flowFromPace("fast")).toBe("Too fast");
	});
});

describe("adviseShot", () => {
	it("starts a new bean from the usual grind, else the default", () => {
		expect(adviseShot([], { grindSize: 8, beanWeight: 18 })).toMatchObject({
			kind: "start",
			grind: 8,
			beanWeight: 18,
			brewWeight: 36,
		});
		expect(adviseShot([])).toMatchObject({ kind: "start", grind: 12 });
	});

	it("ignores other methods", () => {
		expect(
			adviseShot([shot(1, { method: "pour-over", grindSize: 23 })]).kind,
		).toBe("start");
	});

	it("goes two steps finer after a gusher, one after a near miss", () => {
		expect(adviseShot([shot(1, { extractionTime: "9" })])).toMatchObject({
			kind: "finer",
			grind: 6,
			headline: "Go finer: 6",
		});
		expect(adviseShot([shot(1, { extractionTime: "19" })]).grind).toBe(7);
	});

	it("goes coarser after a slow shot", () => {
		expect(adviseShot([shot(1, { extractionTime: "42" })])).toMatchObject({
			kind: "coarser",
			grind: 9,
		});
		expect(adviseShot([shot(1, { extractionTime: "70" })]).grind).toBe(10);
	});

	it("doesn't read an overshot yield as the target", () => {
		expect(
			adviseShot([shot(1, { extractionTime: "12", brewWeight: 60 })])
				.brewWeight,
		).toBe(36);
	});

	it("keeps a well-rated shot whatever the clock said", () => {
		expect(
			adviseShot([shot(1, { extractionTime: "15", overallRating: 4 })]),
		).toMatchObject({ kind: "keep", grind: 8 });
	});

	it("blames the prep when one grind gives two very different times", () => {
		const odd = adviseShot([
			shot(1, { extractionTime: "9" }),
			shot(2, { extractionTime: "30" }),
		]);
		expect(odd).toMatchObject({ kind: "prep", grind: 8 });
		expect(odd.reason).toContain("9s");
		expect(odd.reason).toContain("30s");
	});

	it("moves the grind once the odd shot repeats", () => {
		expect(
			adviseShot([
				shot(1, { extractionTime: "10" }),
				shot(2, { extractionTime: "9" }),
				shot(3, { extractionTime: "30" }),
			]).kind,
		).toBe("finer");
	});

	it("doesn't blame the prep for a bag that aged for weeks", () => {
		expect(
			adviseShot([
				shot(1, { extractionTime: "12" }),
				shot(25, { extractionTime: "30" }),
			]).kind,
		).toBe("finer");
	});

	it("fixes the puck before the grind when it pours from one side", () => {
		for (const flow of ["One-sided", "Uneven"])
			expect(
				adviseShot([shot(1, { extractionTime: "12", flow })]),
			).toMatchObject({ kind: "prep", grind: 8 });
	});

	it("falls back to the flow answer when nobody timed the shot", () => {
		expect(adviseShot([shot(1, { flow: "Too fast" })]).kind).toBe("finer");
		expect(adviseShot([shot(1, { flow: "Struggling" })]).kind).toBe("coarser");
		expect(adviseShot([shot(1)])).toMatchObject({ kind: "keep", grind: 8 });
	});

	it("stops short of a grind that already choked", () => {
		expect(
			adviseShot([
				shot(1, { extractionTime: "10" }),
				shot(2, { extractionTime: "60", grindSize: 6 }),
			]).grind,
		).toBe(7);
	});

	it("keeps the dose and moves the yield when two neighbours straddle the window", () => {
		const slow = shot(2, { extractionTime: "40", grindSize: 7 });
		const fast = shot(1, { extractionTime: "15" });
		expect(adviseShot([fast, slow])).toMatchObject({
			kind: "recipe",
			grind: 7,
			beanWeight: 18,
			brewWeight: 32,
		});
	});

	it("doesn't send you back to a grind that already ran wrong", () => {
		const sour = { overallRating: 3, tasteScore: -2 };
		const loop = adviseShot([
			shot(1, { extractionTime: "30", ...sour }),
			shot(2, { extractionTime: "40", grindSize: 7 }),
			shot(3, { extractionTime: "30", ...sour }),
		]);
		expect(loop).toMatchObject({ kind: "recipe", grind: 8 });
		expect(loop.brewWeight).toBeGreaterThan(36);

		expect(
			adviseShot([
				shot(1, { extractionTime: "27", grindSize: 7, overallRating: 2 }),
				shot(2, { extractionTime: "19", overallRating: 2 }),
				shot(5, { extractionTime: "28", overallRating: 4 }),
			]).grind,
		).toBe(7);
	});

	it("moves strength from what was poured and remembers the new target", () => {
		const watery = shot(2, {
			extractionTime: "28",
			strengthScore: -2,
			overallRating: 3,
		});
		expect(adviseShot([watery]).brewWeight).toBe(32);
		const fixed = shot(1, {
			extractionTime: "26",
			brewWeight: 33,
			overallRating: 3,
		});
		expect(adviseShot([fixed, watery]).brewWeight).toBe(32);
	});

	it("never lets a late hand drift the target", () => {
		const shots = Array.from({ length: 12 }, (_, i) =>
			shot(i + 1, { extractionTime: "28", brewWeight: 39, overallRating: 4 }),
		);
		expect(adviseShot(shots).brewWeight).toBe(36);
	});

	it("never goes below the grinder's finest", () => {
		expect(
			adviseShot([shot(1, { extractionTime: "9", grindSize: 1 })]),
		).toMatchObject({ kind: "recipe", grind: 1, beanWeight: 18.5 });
	});

	it("heads for the grind that already worked", () => {
		const advice = adviseShot([
			shot(1, { extractionTime: "12", grindSize: 9 }),
			shot(4, { extractionTime: "28", grindSize: 5, overallRating: 5 }),
		]);
		expect(advice).toMatchObject({ kind: "finer", grind: 5 });
		expect(advice.reason).toContain("5★");
	});

	it("uses taste once the time is right", () => {
		const timed = { extractionTime: "28", overallRating: 3 };
		expect(adviseShot([shot(1, { ...timed, tasteScore: -3 })])).toMatchObject({
			kind: "finer",
			grind: 7,
		});
		expect(adviseShot([shot(1, { ...timed, tasteScore: 3 })])).toMatchObject({
			kind: "coarser",
			grind: 9,
		});
		expect(
			adviseShot([shot(1, { ...timed, strengthScore: -3 })]),
		).toMatchObject({ kind: "recipe", grind: 8, brewWeight: 32 });
	});
});

/**
 * A month of mornings that follow the advice: the time depends on grind, dose,
 * yield, the bag's age and a hand that varies; taste follows extraction.
 */
function month(perStep: number, noise: number, ageing: number, seed: number) {
	let state = seed;
	const random = () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647 - 0.5;
	};
	const shots: Brews[] = [];
	for (let day = 0; day < 30; day += 1) {
		const plan = adviseShot(shots, { grindSize: 8, beanWeight: 18 });
		const out = Math.round(plan.brewWeight + random() * 3);
		const seconds =
			28 *
			perStep ** (6.4 - ageing * day - plan.grind) *
			(plan.beanWeight / 18) ** 3 *
			(out / 36) *
			(1 + random() * noise);
		const extraction = Math.log2(seconds / 28) * 3 + (out / 36 - 1) * 4;
		const taste = Math.max(-4, Math.min(4, Math.round(extraction) * 2));
		shots.push(
			shot(30 - day, {
				grindSize: plan.grind,
				beanWeight: plan.beanWeight,
				brewWeight: out,
				extractionTime: String(Math.max(1, Math.round(seconds))),
				tasteScore: taste,
				overallRating: Math.max(1, 5 - Math.abs(taste)),
			}),
		);
	}
	const late = shots.slice(12);
	const moves = late
		.slice(1)
		.map((s, i) => Math.sign(s.grindSize - late[i].grindSize))
		.filter((move) => move !== 0);
	return {
		reversals: moves.filter((move, i) => i > 0 && move !== moves[i - 1]).length,
		doses: new Set(shots.map((s) => s.beanWeight)),
		onTime: late.filter((s) => {
			const seconds = Number(s.extractionTime);
			return seconds >= 20 && seconds <= 40;
		}).length,
		total: late.length,
	};
}

describe("following the advice for a month", () => {
	for (const [name, perStep, noise, ageing] of [
		["gentle grinder", 1.25, 0.2, 0],
		["gentle grinder, ageing bag", 1.25, 0.2, 0.03],
		["steep grinder", 1.8, 0.2, 0],
		["steep grinder, ageing bag", 1.8, 0.2, 0.03],
	] as const)
		it(`${name}: settles, on time, at one dose`, () => {
			const runs = Array.from({ length: 200 }, (_, i) =>
				month(perStep, noise, ageing, 1000 + i * 97),
			);
			const mean = (values: number[]) =>
				values.reduce((sum, value) => sum + value, 0) / values.length;
			const summary = {
				reversals: mean(runs.map((run) => run.reversals)),
				restless: mean(runs.map((run) => Number(run.reversals >= 5))),
				onTime: mean(runs.map((run) => run.onTime / run.total)),
			};
			if (process.env.SHOW_SIM) console.log(name, summary);
			expect(runs.every((run) => run.doses.size === 1)).toBe(true);
			expect(summary.restless).toBeLessThan(0.1);
			expect(summary.onTime).toBeGreaterThan(0.8);
		});
});
