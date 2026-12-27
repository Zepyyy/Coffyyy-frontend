import type { Beans } from "@/types/BeanTypes";

export const DEFAULT_BOTANICS: Array<string> = ["Arabica", "Robusta", "?"];
export const DEFAULT_DESIGNATIONS: Array<string> = [
	"Pure Origin",
	"Blend",
	"?",
];
export const DEFAULT_DOMINANT_NOTES: Array<Beans["dominantNote"]> = [
	"Floral",
	"Fruity",
	"Green",
	"Nutty",
	"Roasted",
	"Sour",
	"Spices",
	"Sweet",
];
/** What you can see a shot do. Older brews may hold other words; see `flowLabel`. */
export const DEFAULT_FLOW: Array<string> = [
	"Perfect",
	"Too fast",
	"Too slow",
	"One-sided",
];
export const DEFAULT_OVERALL_RATING: Array<string> = [
	"Excellent",
	"Good",
	"Mid",
	"Horrible",
	"Burnt",
];
