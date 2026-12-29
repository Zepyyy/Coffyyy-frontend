import { describe, expect, it } from "vitest";
import { dyedThread } from "@/components/crest/drawings";
import { CLOTH_NAMES, CLOTHS } from "./cloths";
import { contrast } from "./hex";

describe("cloths", () => {
	it.each(CLOTH_NAMES)("%s can be lettered on, light or dark", (name) => {
		const [pale, dark] = ["#ffffff", "#241a3c"].map((ink) =>
			contrast(ink, CLOTHS[name]),
		);
		expect(Math.max(pale, dark)).toBeGreaterThan(4.5);
	});

	it.each(CLOTH_NAMES)("%s thread shows on the page, day and night", (name) => {
		const thread = (side: "light" | "dark") =>
			dyedThread(CLOTHS[name], side)[1];
		expect(contrast(thread("light"), "#faf8ff")).toBeGreaterThan(2.5);
		expect(contrast(thread("dark"), "#1f1a2c")).toBeGreaterThan(3);
	});
});
