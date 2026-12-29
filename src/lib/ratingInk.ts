/** One hue, stronger with every star. */
const STEPS = [20, 38, 56, 78, 100];

/** The square a cup (or a coffee) is drawn as. */
export const ratingCell = "block size-6 border border-line-strong sm:size-7";

/** Undefined, an empty square, when there is no rating. */
export function ratingInk(rating: number | null | undefined) {
	if (rating == null) return undefined;
	const step = STEPS[Math.min(5, Math.max(1, Math.round(rating))) - 1];
	return `color-mix(in oklab, var(--dye-deep) ${step}%, var(--paper))`;
}
