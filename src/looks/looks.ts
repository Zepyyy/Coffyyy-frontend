/**
 * A look is a whole theme: its colours, typefaces, ornament and gestures.
 * Every look has a light and a dark side; the header's moon turns it over.
 * Tokens live in styles/looks/<id>.css, ornament in components/ornament.
 */
export type LookId = "original" | "whitework";
export type Side = "light" | "dark";

export type Look = {
	id: LookId;
	name: string;
	/** What it is made of, in a few words. */
	note: string;
	/** Page colour, for the browser's own chrome. */
	page: Record<Side, string>;
};

export const LOOKS: readonly Look[] = [
	{
		id: "whitework",
		name: "Whitework",
		note: "Lavender, white embroidery",
		page: { light: "#ffffff", dark: "#181420" },
	},
	{
		id: "original",
		name: "Original",
		note: "Ink, caramel, painted scenes",
		page: { light: "#fcfbfa", dark: "#141210" },
	},
];

/** First visit. index.html paints the same one before React arrives. */
export const DEFAULT_LOOK: LookId = "whitework";

export function readLook(): LookId {
	try {
		const saved = localStorage.getItem("coffyyy:look");
		return LOOKS.find(({ id }) => id === saved)?.id ?? DEFAULT_LOOK;
	} catch {
		return DEFAULT_LOOK;
	}
}
