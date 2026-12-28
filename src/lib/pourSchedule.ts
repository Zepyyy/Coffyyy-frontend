import type { SnapshotRecipe } from "@/types/RecipeTypes";

/** `fraction` is cumulative, of the planned water. */
export type Pour = NonNullable<SnapshotRecipe["pours"]>[number];

export const V60_STARTER_POURS: readonly Pour[] = [
	{ atSeconds: 0, fraction: 0.25 },
	{ atSeconds: 45, fraction: 0.5 },
	{ atSeconds: 75, fraction: 0.75 },
	{ atSeconds: 105, fraction: 1 },
];

export function pourScheduleError(
	pours: readonly Pour[] | undefined,
	method: string,
): string | undefined {
	if (pours === undefined) return undefined;
	if (method !== "pour-over") return "Pour schedules require a V60 recipe.";
	if (!Array.isArray(pours) || pours.length === 0)
		return "Add at least one pour.";
	if (pours[0]?.atSeconds !== 0) return "The first pour must start at 0:00.";

	let previousTime = -1;
	let previousFraction = 0;
	for (const pour of pours) {
		if (
			!pour ||
			!Number.isSafeInteger(pour.atSeconds) ||
			pour.atSeconds <= previousTime
		)
			return "Enter nonnegative cue times in increasing order.";
		if (
			!Number.isFinite(pour.fraction) ||
			pour.fraction <= previousFraction ||
			pour.fraction > 1
		)
			return "Cumulative targets must increase and stay within 100%.";
		previousTime = pour.atSeconds;
		previousFraction = pour.fraction;
	}

	if (previousFraction !== 1) return "The last pour must reach 100%.";
}

export function scaledPours(pours: readonly Pour[], water: number) {
	return pours.map(({ atSeconds, fraction }) => ({
		atSeconds,
		grams:
			fraction === 1 ? water : Math.min(water, Math.round(fraction * water)),
	}));
}

export function clockTime(seconds: number) {
	const s = Math.max(0, Math.round(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export type ScaleTarget = { atSeconds: number; grams: number };
export type PourGuide = { steps: ScaleTarget[]; duration: number };

/** Three roughly equal kettle pours. Round to handy 5 g marks, then top up. */
export function threePours(water: number, duration = 180): ScaleTarget[] {
	const count = Math.max(
		1,
		Math.min(3, Math.round(duration), Math.round(water * 10)),
	);
	const each = water >= 15 ? Math.round(water / count / 5) * 5 : water / count;
	return Array.from({ length: count }, (_, i) => ({
		atSeconds: Math.round((i * duration) / count),
		grams: i === count - 1 ? water : Number((each * (i + 1)).toFixed(1)),
	}));
}

/** An older recipe may only have a time, or only cues. Leave room to drain. */
export function pourGuide(
	water: number,
	pours?: readonly Pour[],
	seconds?: number | null,
): PourGuide {
	const last = pours?.at(-1)?.atSeconds ?? 0;
	const requested = Math.round(seconds ?? 0);
	const duration = requested > last ? requested : Math.max(180, last + 60);
	return {
		duration,
		steps: pours?.length
			? scaledPours(pours, water)
			: threePours(water, duration),
	};
}

export function pourProgress({ steps, duration }: PourGuide, elapsed: number) {
	let index = 0;
	while (steps[index + 1]?.atSeconds <= elapsed) index++;
	const current = steps[index];
	const next = steps[index + 1];
	return {
		index,
		current,
		next,
		add: Number((current.grams - (steps[index - 1]?.grams ?? 0)).toFixed(1)),
		remaining: Math.max(0, duration - elapsed),
		nextIn: next ? next.atSeconds - elapsed : null,
	};
}
