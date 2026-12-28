import { describe, expect, it } from "vitest";
import { methodDefaults } from "./brewForm";
import { type BrewSession, parseSession } from "./brewSession";

const NOW = Date.UTC(2026, 11, 27, 7, 30);
const HOUR = 60 * 60 * 1000;
const running: BrewSession = {
	identity: {
		attemptId: "attempt",
		beanLocalId: "bean",
		machineLocalId: "brewer",
	},
	entryKey: "key",
	startedAt: NOW,
	form: {
		...methodDefaults("pour-over"),
		beanId: 1,
		machineId: 2,
		recipeId: undefined,
	},
	bean: "Guji",
	brewer: "Hario",
	steps: [{ atSeconds: 0, grams: 220 }],
	duration: 180,
	useStarter: false,
};

describe("parseSession", () => {
	const at = (session: unknown, hours: number) =>
		parseSession(JSON.stringify(session), NOW + hours * HOUR);

	it("brings back a running V60, but not yesterday's", () => {
		expect(at(running, 1)).toEqual(running);
		expect(at(running, 13)).toBeNull();
	});

	it("keeps a finished V60 until it is saved or cancelled", () => {
		const finished = {
			...running,
			actuals: { seconds: "180", water: "220", temperature: "" },
		};
		expect(at(finished, 48)).toEqual(finished);
	});

	it("drops anything broken", () => {
		expect(parseSession("{", NOW)).toBeNull();
		expect(parseSession(null, NOW)).toBeNull();
		expect(at({ ...running, duration: undefined }, 0)).toBeNull();
	});
});
