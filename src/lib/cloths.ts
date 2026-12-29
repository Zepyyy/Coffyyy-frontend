/**
 * The cloths a bean's bag can be cut from. Chosen as one set, muted enough to
 * stand beside the lavender: each is far enough from its neighbours to be told
 * apart, and dark or pale enough to be lettered on. In hue order, for the
 * picker. The names are stored with the bean, so never rename one.
 */
export const CLOTHS = {
	rose: "#d38e9d",
	raspberry: "#ab3d56",
	wine: "#662835",
	coral: "#d38878",
	clay: "#9b513a",
	chestnut: "#7f5a43",
	cocoa: "#523930",
	apricot: "#ce8e58",
	honey: "#c1974d",
	straw: "#bfb272",
	pear: "#969f60",
	moss: "#506d41",
	sage: "#89a792",
	pine: "#2c5747",
	teal: "#3d727f",
	bluebell: "#4d5a8e",
	lavender: "#a195c9",
	iris: "#654d96",
	aubergine: "#47345a",
	plum: "#6e3d71",
	mulberry: "#88375f",
	silver: "#9f9da7",
} as const;

export type Cloth = keyof typeof CLOTHS;

export const CLOTH_NAMES = Object.keys(CLOTHS) as Cloth[];
