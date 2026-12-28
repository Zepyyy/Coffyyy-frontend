import { describe, expect, it } from "vitest";
import { countryNames, placeLabel, shortPlace, splitOrigin } from "./origins";

describe("splitOrigin", () => {
	it("keeps countries, spelled one way, and moves the rest to region", () => {
		expect(splitOrigin(["Ethiopia", "Guji"])).toEqual({
			origin: ["Ethiopia"],
			region: ["Guji"],
		});
		expect(splitOrigin(["Antigua", "guatemala "])).toEqual({
			origin: ["Guatemala"],
			region: ["Antigua"],
		});
		expect(splitOrigin(["Costa rica", "Costa Rica"]).origin).toEqual([
			"Costa Rica",
		]);
	});

	it("loses nothing it does not know", () => {
		expect(splitOrigin(["Yirgacheff", "?"])).toEqual({
			origin: [],
			region: ["Yirgacheff", "?"],
		});
	});
});

it("tidies typed countries without refusing unknown ones", () => {
	expect(countryNames(["costa rica", "Réunion", "Costa Rica"])).toEqual([
		"Costa Rica",
		"Réunion",
	]);
});

it("names a place, region first, and a country where room is short", () => {
	const bean = { origin: ["Guatemala"], region: ["Antigua"] };
	expect(placeLabel(bean)).toBe("Antigua, Guatemala");
	expect(shortPlace(bean)).toBe("Guatemala");
	expect(shortPlace({ origin: [], region: ["Guji"] })).toBe("Guji");
});
