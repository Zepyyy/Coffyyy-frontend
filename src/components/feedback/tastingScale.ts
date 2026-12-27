/**
 * The words a cup is judged in, and the scores they are stored as. Scores keep
 * the snapshot's -5..5 axes (sour to bitter, weak to strong).
 */
import { methodConfig } from "@/lib/brewMethods";
import type { BrewMethod } from "@/types/BrewTypes";

export type TastingOption = { label: string; value: number };

export const TASTE_OPTIONS: readonly TastingOption[] = [
	{ label: "Very sour", value: -4 },
	{ label: "Sour", value: -2 },
	{ label: "Balanced", value: 0 },
	{ label: "Bitter", value: 2 },
	{ label: "Very bitter", value: 4 },
];

export const STRENGTH_OPTIONS: readonly TastingOption[] = [
	{ label: "Watery", value: -2 },
	{ label: "Right", value: 0 },
	{ label: "Heavy", value: 2 },
];

/** What each star means, by what you did with the cup. Index 0 is one star. */
export const RATING_WORDS = [
	"Poured it out",
	"Drank it anyway",
	"Fine",
	"Would make it again",
	"Best I’ve made",
] as const;

/** The two ends of the stars, shown until one is chosen. */
export const RATING_ENDS = "1 poured it out · 5 best I’ve made";

/**
 * The option closest to a stored score, the milder one on a tie. Older brews
 * hold any whole score from -5 to 5; this is for display only.
 */
export function nearestOption(
	options: readonly TastingOption[],
	score: number | null | undefined,
): TastingOption | null {
	if (score == null || !Number.isFinite(score)) return null;
	return options.reduce((best, option) => {
		const closer =
			Math.abs(option.value - score) - Math.abs(best.value - score);
		if (closer !== 0) return closer < 0 ? option : best;
		return Math.abs(option.value) < Math.abs(best.value) ? option : best;
	});
}

/**
 * Where to move the grind after this taste. Null for espresso, whose advice
 * also reads the clock and lives in `lib/espresso`.
 */
export function tasteDirection(
	taste: number | null | undefined,
	method: BrewMethod | undefined,
): string | null {
	if (methodConfig(method).method === "espresso") return null;
	const option = nearestOption(TASTE_OPTIONS, taste);
	if (!option) return null;
	if (option.value === 0) return "Keep this grind next time.";
	const amount = Math.abs(option.value) > 2 ? "clearly" : "a little";
	const way = option.value < 0 ? "finer" : "coarser";
	return `Next time, grind ${amount} ${way}.`;
}
