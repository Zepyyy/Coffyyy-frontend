/**
 * What tells a bean apart at a glance: a drawing and a cloth. You choose them,
 * or its flavours do: two beans then only share a crest when their flavours
 * leave no choice.
 */
import { type Drawing, DRAWING_NAMES } from "@/components/crest/drawings";
import { CLOTH_NAMES, type Cloth } from "@/lib/cloths";
import { oneOf } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";

export type Crest = { drawing: Drawing; cloth: Cloth };

type Flavoured = Pick<Beans, "id" | "flavors" | "dominantNote" | "crest">;

/**
 * First match wins, so "yellow plum" comes before "plum". Fruit and flowers
 * come before what most coffees taste of (chocolate, caramel, nuts).
 */
const FRUIT: Array<[RegExp, Drawing, Cloth]> = [
	[/strawberr/, "strawberry", "raspberry"],
	[/blueberr|bilberr|blackcurrant|cassis/, "blueberry", "bluebell"],
	[/blackberr|mulberr/, "bramble", "aubergine"],
	[/raspberr|red berr|red fruit|currant|cranberr|berr/, "bramble", "mulberry"],
	[/cherr/, "cherry", "wine"],
	[/apricot/, "apricot", "apricot"],
	[/peach|nectarine/, "peach", "coral"],
	[/(yellow|golden) plum|mirabelle/, "plum", "honey"],
	[/plum|prune|\bdates?\b/, "plum", "plum"],
	[/\bfigs?\b/, "fig", "aubergine"],
	[/pear/, "pear", "pear"],
	[/pineapple|mango|papaya|passion|tropical|guava/, "pineapple", "honey"],
	[/apple|quince/, "apple", "moss"],
	[/lychee|litchi|rambutan/, "lychee", "rose"],
	[/grapefruit|blood orange/, "citrus", "coral"],
	[/orange|mandarin|tangerine|clementine|marmalade/, "citrus", "apricot"],
	[/lime\b/, "citrus", "pear"],
	[/lemon|citrus|bergamot|yuzu/, "citrus", "straw"],
	[/grape|raisin|wine/, "grape", "plum"],
	[
		/floral|flower|jasmin|rose|hibiscus|lavender|violet|elder/,
		"blossom",
		"lavender",
	],
];
const PANTRY: Array<[RegExp, Drawing, Cloth]> = [
	[/vanilla/, "vanilla", "straw"],
	[/maple/, "maple", "clay"],
	[/honey/, "honeycomb", "honey"],
	[/cane|panela|molasses/, "cane", "sage"],
	[/hazelnut|walnut|pecan|macadamia|\bnuts?\b|nutty/, "hazelnut", "chestnut"],
	[/almond|marzipan|nougat|praline|peanut/, "almond", "chestnut"],
	[/spice|anise|cinnamon|clove|cardamom|pepper|ginger/, "anise", "clay"],
	[/\bteas?\b|mint|herb|grass/, "herb", "pine"],
	[/toast|bread|biscuit|cereal|malt|\boats?\b|grain|cookie/, "wheat", "straw"],
	[/wood|cedar|oak|tobacco|earth/, "wood", "chestnut"],
	[/caramel|toffee|butterscotch|sugar|syrup/, "caramel", "apricot"],
	[/choco|cocoa|cacao/, "cocoa", "cocoa"],
];

/** Without a flavour to draw, the dominant note still gives a colour. */
const NOTES: Record<string, Cloth> = {
	Fruity: "mulberry",
	Nutty: "chestnut",
	Floral: "lavender",
	Green: "sage",
	Roasted: "cocoa",
	Sour: "pear",
	Spices: "clay",
	Sweet: "rose",
};

/** One object per crest, so equal crests are the same to React. */
const made = new Map<string, Crest>();
export function crest(drawing: Drawing, cloth: Cloth): Crest {
	const key = `${drawing} ${cloth}`;
	const known = made.get(key) ?? { drawing, cloth };
	made.set(key, known);
	return known;
}

const DRAWN = [FRUIT, PANTRY].map((shelf) =>
	shelf.map(([words, ...rest]) => ({ words, crest: crest(...rest) })),
);
/** Nothing is known about this coffee yet. */
export const BLANK_CREST = crest("branch", "silver");

/** Every crest a bean's flavours allow, the most telling first. */
function choices({ flavors }: Flavoured): Crest[] {
	const words = (flavors ?? []).map((flavor) => flavor.toLowerCase());
	const found = DRAWN.flatMap((shelf) =>
		words.map((word) => shelf.find((entry) => entry.words.test(word))?.crest),
	);
	return [...new Set(found.filter((entry) => entry != null))];
}

/**
 * A crest for every bean. The oldest beans choose first, so a new bean never
 * changes one you already know. What you chose yourself is laid over that at
 * the end, so it never changes another bean either.
 */
export function beanCrests(beans: readonly Flavoured[]): Map<number, Crest> {
	const worn = new Map<Crest, number>();
	const given = new Map<number, Crest>();
	for (const bean of [...beans].sort((a, b) => a.id - b.id)) {
		const count = (option: Crest) => worn.get(option) ?? 0;
		const [first, ...rest] = choices(bean);
		const note = NOTES[bean.dominantNote ?? ""];
		const chosen = first
			? rest.reduce((a, b) => (count(b) < count(a) ? b : a), first)
			: note
				? crest("branch", note)
				: BLANK_CREST;
		worn.set(chosen, count(chosen) + 1);
		given.set(
			bean.id,
			// A name this version does not know falls back to the flavours.
			crest(
				oneOf(DRAWING_NAMES, bean.crest?.drawing, chosen.drawing),
				oneOf(CLOTH_NAMES, bean.crest?.cloth, chosen.cloth),
			),
		);
	}
	return given;
}
