import { describe, expect, it } from "vitest";
import { methodDefaults } from "./brewForm";
import {
	openShot,
	parseShotSession,
	resultMissing,
	type ShotResult,
	type ShotSession,
	shotActuals,
	shotElapsed,
	shotFlow,
	shotReading,
	stopShot,
	yieldChoices,
} from "./shotSession";

const NOW = Date.UTC(2026, 11, 27, 7, 30);
const plan = {
	identity: {
		attemptId: "attempt",
		beanLocalId: "bean",
		machineLocalId: "machine",
	},
	entryKey: "key",
	form: {
		...methodDefaults("espresso"),
		grindSize: 8,
		beanId: 1,
		machineId: 2,
		recipeId: undefined,
	},
	bean: "Guji",
	brewer: "Linea",
};
const running = openShot(plan, true, NOW);
const finished = (
	result: Partial<ShotResult>,
	session: ShotSession = running,
): ShotSession => ({
	...session,
	result: { yield: null, seconds: "", flow: null, notes: "", ...result },
});

describe("parseShotSession", () => {
	const store = (session: unknown) => JSON.stringify(session);

	it("brings back a running or finished shot", () => {
		expect(parseShotSession(store(running), NOW + 9000)).toEqual(running);
		const done = stopShot(running, NOW + 9000);
		expect(parseShotSession(store(done), NOW + 60_000)).toEqual(done);
	});

	it("drops yesterday's shot", () => {
		const hours = 60 * 60 * 1000;
		expect(parseShotSession(store(running), NOW + 11 * hours)).not.toBeNull();
		expect(parseShotSession(store(running), NOW + 13 * hours)).toBeNull();
	});

	it("keeps a measured shot until it is saved or cancelled", () => {
		const days = 24 * 60 * 60 * 1000;
		for (const result of [{ yield: 37 }, { seconds: "28" }])
			expect(
				parseShotSession(store(finished(result)), NOW + 3 * days),
			).not.toBeNull();
		expect(parseShotSession(store(finished({})), NOW + 3 * days)).toBeNull();
	});

	it("rejects anything it can't resume", () => {
		for (const raw of [
			null,
			"",
			"nope",
			"{}",
			store({ ...running, identity: { attemptId: "x" } }),
			store({ ...running, startedAt: "soon" }),
			store({ ...running, startedAt: null }),
			store({ ...running, form: { ...running.form, grindSize: null } }),
			store({ ...running, result: { yield: "36" } }),
		])
			expect(parseShotSession(raw, NOW)).toBeNull();
	});
});

describe("running a shot", () => {
	it("counts from the start, whatever happened in between", () => {
		expect(shotElapsed(running, NOW + 28_900)).toBe(28);
		expect(shotElapsed(running, NOW - 5000)).toBe(0);
	});

	it("hands the time to the result and leaves the yield open", () => {
		expect(stopShot(running, NOW + 9400).result).toEqual({
			yield: null,
			seconds: "9",
			flow: null,
			notes: "",
		});
	});

	it("doesn't record a mis-tap or a forgotten timer", () => {
		expect(stopShot(running, NOW + 300).result?.seconds).toBe("");
		expect(stopShot(running, NOW + 600_000).result?.seconds).toBe("");
	});

	it("opens an untimed shot at its result", () => {
		expect(openShot(plan, false, NOW)).toMatchObject({
			startedAt: null,
			result: { yield: null, seconds: "" },
		});
	});

	it("reads the clock against the target", () => {
		expect([24, 25, 32, 33, 500].map(shotReading)).toEqual([
			"early",
			"ready",
			"ready",
			"long",
			"forgotten",
		]);
	});
});

describe("result", () => {
	it("answers flow from the time until the person does", () => {
		const fast = { yield: 36, seconds: "9" };
		expect(shotFlow(finished(fast))).toEqual({
			value: "Too fast",
			fromTime: true,
		});
		expect(shotFlow(finished({ ...fast, flow: "One-sided" }))).toEqual({
			value: "One-sided",
			fromTime: false,
		});
		expect(shotFlow(finished({ ...fast, flow: "" })).value).toBe("");
		expect(shotFlow(finished({ yield: 36, seconds: "28" })).value).toBe("");
	});

	it("needs a yield, and a readable time if there is one", () => {
		expect(resultMissing(finished({}).result!)).toMatch(/weight/);
		expect(resultMissing(finished({ yield: 36 }).result!)).toBeNull();
		expect(
			resultMissing(finished({ yield: 36, seconds: "abc" }).result!),
		).toMatch(/seconds/);
		expect(
			resultMissing(finished({ yield: 36, seconds: "28,5" }).result!),
		).toBeNull();
	});

	it("saves what came out, not what was planned", () => {
		expect(shotActuals(running)).toBeNull();
		expect(shotActuals(finished({ seconds: "9" }))).toBeNull();
		expect(
			shotActuals(finished({ yield: 41.5, seconds: "0:09", notes: "wet" })),
		).toMatchObject({
			grindSize: 8,
			beanWeight: 18,
			brewWeight: 41.5,
			extractionTime: "9",
			flow: "Too fast",
			notes: "wet",
		});
	});

	it("offers whole grams around the target", () => {
		expect(yieldChoices(35.6)).toEqual([32, 34, 36, 38, 40]);
	});
});
