/**
 * Espresso dial-in: reads how a shot ran and says what to change next time.
 * Pure functions; the UI shows the returned numbers and sentences as they are.
 *
 * Grind numbers follow the app's grinder scale: lower is finer.
 */
import { methodConfig } from "@/lib/brewMethods";
import { flowLabel } from "@/lib/brewFormat";
import { formatExtractionTime, parseExtractionTime } from "@/lib/utils";
import type { Brews } from "@/types/BrewTypes";

/** The time to aim for, in seconds. */
export const SHOT_TARGET = { min: 25, max: 32 } as const;
/** Outside these seconds the grind is off, not just the timing. */
const SHOT_LIMITS = { min: 22, max: 36 } as const;
/** Yield ratios the target time covers as is. */
const RATIO_RANGE = { min: 1.5, max: 2.5 } as const;
/** Same grind, this many seconds apart: the prep changed, not the grind. */
const ODD_SHOT_SECONDS = 12;
/** Beans age, so what a grind did longer ago than this no longer counts. */
const RECENT_MS = 10 * 24 * 60 * 60 * 1000;
/** Doses this close (g) are the same dose. */
const SAME_DOSE = 0.3;
/** Target ratio: where it starts, how far it moves at once, where it stops. */
const TARGET_RATIO = { start: 2, step: 0.2, min: 1.6, max: 2.4 } as const;
/** Shots of one bean that still shape its advice. */
const HISTORY = 40;
const GOOD_RATING = 4;
const OFF_TASTE = 2;

export type ShotPace = "fast" | "good" | "slow";

/**
 * Seconds as if the shot had stopped at a normal espresso ratio, so 18 g → 20 g
 * in 28s reads as the choked shot it was.
 */
function comparableSeconds(
	seconds: number,
	beanWeight: number | null | undefined,
	brewWeight: number | null | undefined,
): number {
	if (!beanWeight || !brewWeight) return seconds;
	const ratio = brewWeight / beanWeight;
	const nearest = Math.min(RATIO_RANGE.max, Math.max(RATIO_RANGE.min, ratio));
	return (seconds * nearest) / ratio;
}

/** How a shot ran, from its clock and scale. Null when it wasn't timed. */
export function shotPace(
	seconds: number | null | undefined,
	beanWeight?: number | null,
	brewWeight?: number | null,
): ShotPace | null {
	if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return null;
	const comparable = comparableSeconds(seconds, beanWeight, brewWeight);
	if (comparable < SHOT_LIMITS.min) return "fast";
	if (comparable > SHOT_LIMITS.max) return "slow";
	return "good";
}

/** The flow answer the clock already gives; null leaves it to the eyes. */
export function flowFromPace(pace: ShotPace | null): string | null {
	if (pace === "fast") return "Too fast";
	if (pace === "slow") return "Too slow";
	return null;
}

export type ShotAdvice = {
	kind: "start" | "keep" | "finer" | "coarser" | "prep" | "recipe";
	grind: number;
	beanWeight: number;
	/** Target yield, in whole grams: nobody stops a scale at 32.4. */
	brewWeight: number;
	/** The instruction: "Go finer: 6". */
	headline: string;
	/** Why, in one or two plain sentences. */
	reason: string;
	/** The brew this was read from. */
	from: Brews | null;
};

const round1 = (value: number) => Number(value.toFixed(1));

function brewPace(brew: Brews): ShotPace | null {
	const timed = shotPace(
		parseExtractionTime(brew.extractionTime),
		brew.beanWeight,
		brew.brewWeight,
	);
	if (timed) return timed;
	const flow = flowLabel(brew.flow);
	if (flow === "Too fast") return "fast";
	if (flow === "Too slow") return "slow";
	return null;
}

function brewSeconds(brew: Brews): number | null {
	const seconds = parseExtractionTime(brew.extractionTime);
	return seconds == null || seconds <= 0
		? null
		: comparableSeconds(seconds, brew.beanWeight, brew.brewWeight);
}

const brewRatio = (brew: Brews): number | null =>
	brew.beanWeight && brew.brewWeight ? brew.brewWeight / brew.beanWeight : null;

/** "36 g in 9s", or what is known of it. */
function ranLike(brew: Brews): string {
	const time = formatExtractionTime(brew.extractionTime);
	return time ? `${brew.brewWeight} g in ${time}` : `${brew.brewWeight} g`;
}

const tastedGood = (brew: Brews) =>
	(brew.overallRating ?? 0) >= GOOD_RATING &&
	Math.abs(brew.tasteScore ?? 0) <= OFF_TASTE;

/** How far outside the limits a shot ran, as a factor; 1 is on time. */
function offBy(brew: Brews): number {
	const seconds = brewSeconds(brew);
	if (seconds == null) return brewPace(brew) === "good" ? 1 : 2;
	if (seconds < SHOT_LIMITS.min) return SHOT_LIMITS.min / seconds;
	return Math.max(1, seconds / SHOT_LIMITS.max);
}

type Step = Omit<ShotAdvice, "beanWeight" | "brewWeight" | "from"> & {
	/** Target yield as x in 1:x. */
	ratio: number;
	beanWeight?: number;
};

/**
 * The advice after `shots[0]` (newest first), given the ratio that shot was
 * meant to reach.
 */
function nextStep(shots: readonly Brews[], ratio: number): Step {
	const last = shots[0];
	const config = methodConfig("espresso");
	const dose = last.beanWeight || config.dose.default;
	const grind = last.grindSize;
	const grams = (r: number) => Math.round(dose * r);
	const lastRatio = brewRatio(last) ?? ratio;
	const nudge = (r: number, by: number) =>
		Math.min(TARGET_RATIO.max, Math.max(TARGET_RATIO.min, round1(r + by)));

	if (tastedGood(last)) {
		// A few grams over is a late hand, not a new recipe.
		const moved = Math.abs(lastRatio - ratio) > TARGET_RATIO.step;
		const usable = lastRatio >= RATIO_RANGE.min && lastRatio <= RATIO_RANGE.max;
		return {
			kind: "keep",
			grind,
			ratio: moved && usable ? lastRatio : ratio,
			headline: `Stay at ${grind}`,
			reason: `You gave the last shot ${last.overallRating}★. Do the same again.`,
		};
	}

	if (flowLabel(last.flow) === "One-sided")
		return {
			kind: "prep",
			grind,
			ratio,
			headline: `Stay at ${grind}, fix the puck`,
			reason:
				"It poured from one side: water found a gap. Break up clumps, level the coffee, tamp flat.",
		};

	const recent = shots.filter(
		(shot) =>
			+new Date(last.date) - +new Date(shot.date) <= RECENT_MS &&
			Math.abs((shot.beanWeight || dose) - dose) <= SAME_DOSE,
	);
	/** The latest thing each other grind did with this dose. */
	const latestAt = new Map<number, Brews>();
	for (const shot of recent)
		if (shot.grindSize !== grind && !latestAt.has(shot.grindSize))
			latestAt.set(shot.grindSize, shot);
	const good = shots.find(tastedGood);
	/** The grind of the best-known cup, unless it has stopped working since. */
	const goodGrind = (() => {
		if (!good || good.grindSize === grind) return null;
		const latest = latestAt.get(good.grindSize);
		return !latest || tastedGood(latest) ? good.grindSize : null;
	})();

	const pace = brewPace(last);
	const seconds = brewSeconds(last);

	if (pace === "fast" || pace === "slow") {
		const before = recent
			.slice(1)
			.find((shot) => shot.grindSize === grind && brewSeconds(shot) != null);
		const beforeSeconds = before ? brewSeconds(before) : null;
		if (
			before &&
			seconds != null &&
			beforeSeconds != null &&
			Math.abs(beforeSeconds - seconds) >= ODD_SHOT_SECONDS
		)
			return {
				kind: "prep",
				grind,
				ratio,
				headline: `Stay at ${grind}, fix the puck`,
				reason: `Grind ${grind} gave you ${formatExtractionTime(last.extractionTime)}, and ${formatExtractionTime(before.extractionTime)} the time before. Same grind, so it's the prep: weigh the dose, break up clumps, tamp flat.`,
			};

		const finer = pace === "fast";
		const sign = finer ? -1 : 1;
		const beyond = [...latestAt.values()].filter(
			(shot) => (shot.grindSize - grind) * sign > 0,
		);
		const nearest = (list: Brews[]) =>
			list.reduce<Brews | null>(
				(a, b) => (a == null || (a.grindSize - b.grindSize) * sign > 0 ? b : a),
				null,
			);
		/** The nearest grind that overshoots the other way. */
		const wall = nearest(
			beyond.filter((shot) => brewPace(shot) === (finer ? "slow" : "fast")),
		);
		const ran = `Last shot ran ${finer ? "too fast" : "too slow"}: ${ranLike(last)}.`;

		if (wall && Math.abs(wall.grindSize - grind) <= 1) {
			// No whole step between them: take the closer grind and let the yield
			// make up the time. The dose stays the one constant.
			const closer = offBy(wall) < offBy(last) ? wall : last;
			const slow = brewPace(closer) === "slow";
			const next = nudge(ratio, slow ? -TARGET_RATIO.step : TARGET_RATIO.step);
			const fastGrind = finer ? grind : wall.grindSize;
			const slowGrind = finer ? wall.grindSize : grind;
			const between = `${fastGrind} runs fast and ${slowGrind} runs slow.`;
			return next === ratio
				? {
						kind: "recipe",
						grind: closer.grindSize,
						ratio,
						headline: `Settle on ${closer.grindSize}`,
						reason: `${between} ${closer.grindSize} comes closest, so go by taste from here.`,
					}
				: {
						kind: "recipe",
						grind: closer.grindSize,
						ratio: next,
						headline: `Grind ${closer.grindSize}, stop at ${grams(next)} g`,
						reason: `${between} Use ${closer.grindSize} and stop ${slow ? "a little earlier" : "a little later"}.`,
					};
		}
		if (finer && grind <= 1) {
			const more = round1(Math.min(config.dose.max, dose + 0.5));
			return {
				kind: "recipe",
				grind,
				ratio,
				beanWeight: more,
				headline: `Stay at ${grind}, dose ${more} g`,
				reason: `${ran} The grinder is at its finest, so use a little more coffee.`,
			};
		}

		const known =
			goodGrind != null && (goodGrind - grind) * sign > 0 ? goodGrind : null;
		const far = seconds != null && (finer ? seconds < 15 : seconds > 50);
		let next = known ?? Math.max(1, grind + sign * (far ? 2 : 1));
		if (wall && (next - wall.grindSize) * sign >= 0)
			next = wall.grindSize - sign;
		next = round1(next);
		return {
			kind: finer ? "finer" : "coarser",
			grind: next,
			ratio,
			headline: `Go ${finer ? "finer" : "coarser"}: ${next}`,
			reason:
				next === known
					? `${ran} ${next} already gave you ${good?.overallRating}★.`
					: `${ran} Aim for ${SHOT_TARGET.min}–${SHOT_TARGET.max}s.`,
		};
	}

	const taste = last.tasteScore;
	if (taste != null && Math.abs(taste) >= OFF_TASTE) {
		const sour = taste < 0;
		const next = round1(Math.max(1, grind + (sour ? -1 : 1)));
		const neighbour = latestAt.get(next);
		const blocked =
			next === grind ||
			(neighbour != null &&
				(brewPace(neighbour) === (sour ? "slow" : "fast") ||
					(neighbour.tasteScore ?? 0) * taste < 0));
		if (!blocked)
			return {
				kind: sour ? "finer" : "coarser",
				grind: next,
				ratio,
				headline: `Go ${sour ? "finer" : "coarser"}: ${next}`,
				reason: sour
					? "Last shot tasted sour. A finer grind pulls out more sweetness."
					: "Last shot tasted bitter. A coarser grind pulls out less of it.",
			};
		// The next grind over is already ruled out, so change how long it runs.
		const target = nudge(ratio, sour ? TARGET_RATIO.step : -TARGET_RATIO.step);
		if (target !== ratio)
			return {
				kind: "recipe",
				grind,
				ratio: target,
				headline: `Stay at ${grind}, stop at ${grams(target)} g`,
				reason: sour
					? `Last shot tasted sour, and ${next} is too fine. Let it run a little longer.`
					: `Last shot tasted bitter, and ${next} is too coarse. Stop it a little earlier.`,
			};
	}

	const strength = last.strengthScore;
	if (strength != null && Math.abs(strength) >= OFF_TASTE) {
		const weak = strength < 0;
		const by = weak ? -TARGET_RATIO.step : TARGET_RATIO.step;
		// Missing the target explains it; otherwise move on from what was poured.
		const missed = weak
			? lastRatio - ratio > TARGET_RATIO.step
			: ratio - lastRatio > TARGET_RATIO.step;
		const target = missed
			? ratio
			: nudge(
					weak ? Math.min(ratio, lastRatio) : Math.max(ratio, lastRatio),
					by,
				);
		if (missed || target !== ratio)
			return {
				kind: "recipe",
				grind,
				ratio: target,
				headline: `Stay at ${grind}, stop at ${grams(target)} g`,
				reason: weak
					? "Last shot was watery. Same grind, less in the cup."
					: "Last shot was too heavy. Same grind, let it run a little longer.",
			};
	}

	if (good && goodGrind != null && (last.overallRating ?? 5) <= 2)
		return {
			kind: goodGrind < grind ? "finer" : "coarser",
			grind: goodGrind,
			ratio,
			headline: `Back to ${goodGrind}`,
			reason: `The last shot at ${grind} wasn't it. ${goodGrind} gave you ${good.overallRating}★.`,
		};

	return {
		kind: "keep",
		grind,
		ratio,
		headline: `Stay at ${grind}`,
		reason:
			pace === "good"
				? `Last shot ran ${ranLike(last)}, right on time.${last.overallRating == null ? " Rate the next one to fine-tune it." : ""}`
				: "The last shot wasn't timed. Time this one and the next gets a real suggestion.",
	};
}

/**
 * What to set for the next shot of one bean.
 *
 * `brews` are that bean's brews in any order; only espresso counts. `usual` is
 * the latest espresso of any bean, the starting point for a bean with none.
 *
 * Taste wins over the clock, the clock over taste direction, and one odd shot
 * is repeated before the grind moves. The target ratio isn't stored on a brew,
 * so it is replayed from the bean's first shot: only advice moves it, never a
 * hand that stopped late.
 */
export function adviseShot(
	brews: readonly Brews[],
	usual?: Pick<Brews, "grindSize" | "beanWeight"> | null,
): ShotAdvice {
	const config = methodConfig("espresso");
	const shots = brews
		.filter((brew) => brew.method === "espresso" && brew.grindSize != null)
		.sort((a, b) => +new Date(b.date) - +new Date(a.date))
		.slice(0, HISTORY);
	const last = shots[0];

	if (!last) {
		const grind = usual?.grindSize ?? config.grind.default;
		const beanWeight = usual?.beanWeight || config.dose.default;
		return {
			kind: "start",
			grind,
			beanWeight,
			brewWeight: Math.round(beanWeight * TARGET_RATIO.start),
			headline: `Start at ${grind}`,
			reason: usual
				? "First shot of this bean, so start from your usual grind and time it."
				: "First shot of this bean. Time it and the next one gets a real suggestion.",
			from: null,
		};
	}

	let ratio: number = TARGET_RATIO.start;
	for (let i = shots.length - 1; i > 0; i -= 1)
		ratio = nextStep(shots.slice(i), ratio).ratio;
	const step = nextStep(shots, ratio);
	const beanWeight =
		step.beanWeight ?? (last.beanWeight || config.dose.default);
	return {
		kind: step.kind,
		grind: step.grind,
		beanWeight,
		brewWeight: Math.round(beanWeight * step.ratio),
		headline: step.headline,
		reason: step.reason,
		from: last,
	};
}
