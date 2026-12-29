import { describe, expect, it } from "vitest";
import { BLANK_CREST, beanCrests } from "./crests";

const bean = (id: number, ...flavors: string[]) => ({
	id,
	flavors,
	dominantNote: "" as const,
});
const drawn = (beans: Parameters<typeof beanCrests>[0]) =>
	Object.fromEntries(
		[...beanCrests(beans)].map(([id, { drawing }]) => [id, drawing]),
	);

describe("beanCrests", () => {
	it("draws the most telling flavour, not the first one written", () => {
		expect(drawn([bean(1, "Milk chocolate", "Pear", "Silky")])).toEqual({
			1: "pear",
		});
	});

	it("tells look-alike words apart", () => {
		expect(
			drawn([
				bean(1, "Pineapple"),
				bean(2, "Green apple"),
				bean(3, "Pink grapefruit"),
				bean(4, "Red grape"),
				bean(5, "Roasted almond"),
				bean(6, "Cane sugar"),
			]),
		).toEqual({
			1: "pineapple",
			2: "apple",
			3: "citrus",
			4: "grape",
			5: "almond",
			6: "cane",
		});
		const [yellow, purple] = beanCrests([
			bean(1, "Yellow plum"),
			bean(2, "Plum"),
		]).values();
		expect(yellow.cloth).not.toBe(purple.cloth);
	});

	it("gives a shared flavour to the older bean, in any order", () => {
		const beans = [bean(2, "Dried fig", "Vanilla"), bean(1, "Fig jam")];
		expect(drawn(beans)).toEqual({ 1: "fig", 2: "vanilla" });
	});

	it("never changes a known bean when another is added", () => {
		const beans = [bean(1, "Peach"), bean(2, "Peach", "Lychee")];
		const before = beanCrests(beans);
		const after = beanCrests([...beans, bean(3, "Lychee", "Peach")]);
		for (const { id } of beans) expect(after.get(id)).toBe(before.get(id));
	});

	it("wears what you chose, without changing another bean", () => {
		const beans = [bean(1, "Peach"), bean(2, "Peach", "Lychee")];
		const before = beanCrests(beans);
		const after = beanCrests([
			{ ...beans[0], crest: { drawing: "lychee", cloth: "iris" } },
			beans[1],
		]);
		expect(after.get(1)).toEqual({ drawing: "lychee", cloth: "iris" });
		expect(after.get(2)).toBe(before.get(2));
	});

	it("leaves the rest to the flavours, also for a name it does not know", () => {
		const peach = bean(1, "Peach");
		const worn = (crest: object) => beanCrests([{ ...peach, crest }]).get(1);
		expect(worn({ cloth: "iris" })).toEqual({
			drawing: "peach",
			cloth: "iris",
		});
		expect(worn({ drawing: "durian", cloth: "iris" })?.drawing).toBe("peach");
	});

	it("falls back to the dominant note, then to a blank cloth", () => {
		const crests = beanCrests([
			{ id: 1, flavors: ["Fruit?"], dominantNote: "Fruity" },
			bean(2),
		]);
		expect(crests.get(1)?.drawing).toBe("branch");
		expect(crests.get(1)).not.toBe(BLANK_CREST);
		expect(crests.get(2)).toBe(BLANK_CREST);
	});
});
