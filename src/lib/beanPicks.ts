/**
 * Which bean to brew: what one method's brews say about each bean, and the
 * order to offer them in. Pure functions over beans and brews.
 */
import { methodConfig } from "@/lib/brewMethods";
import { adviseShot } from "@/lib/espresso";
import { newestFirst } from "@/lib/utils";
import { verdictOption } from "@/lib/verdict";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod, Brews } from "@/types/BrewTypes";

/** What a bean's brews with one method add up to. */
export type BeanGlance = {
	beanId: number;
	brewCount: number;
	ratedCount: number;
	avgRating: number | null;
	/** The grind to set next; null when never brewed with this method. */
	grind: number | null;
	lastBrewedAt: Date | null;
};

export type BeanPick = {
	bean: Beans;
	glance: BeanGlance;
	/** Why this bean, from what was logged. */
	reason: string;
	/** Never brewed with this method. */
	untried: boolean;
};

export type BeanPicks = {
	method: BrewMethod;
	/** At most `PICK_LIMIT` beans worth brewing now, best first. */
	picks: BeanPick[];
	/** Every bean: best first, finished bags last. */
	shelf: Beans[];
	glances: Map<number, BeanGlance>;
};

const PICK_LIMIT = 3;
const NEUTRAL = 3;
/** How many cups an opinion of the bean weighs against its rated brews. */
const PRIOR_CUPS = 2;
const VERDICT_SCORE: Record<string, number> = {
	Excellent: 5,
	Good: 4,
	Mid: 2.5,
	Horrible: 1,
};

/** `brews` may mix methods and come in any order. */
export function beanGlance(
	beanId: number,
	brews: readonly Brews[],
	method: BrewMethod,
): BeanGlance {
	const own = brews
		.filter((brew) => brew.beanId === beanId && brew.method === method)
		.sort(newestFirst);
	const rated = own.filter((brew) => brew.overallRating != null);
	const total = rated.reduce((sum, brew) => sum + (brew.overallRating ?? 0), 0);
	return {
		beanId,
		brewCount: own.length,
		ratedCount: rated.length,
		avgRating: rated.length > 0 ? total / rated.length : null,
		grind: nextGrind(own, method),
		lastBrewedAt: own[0] ? new Date(own[0].date) : null,
	};
}

/** The grind the brew form opens at, so Home and the form always agree. */
function nextGrind(own: Brews[], method: BrewMethod): number | null {
	const ground = own.filter((brew) => brew.grindSize);
	if (ground.length === 0) return null;
	if (method === "espresso") return adviseShot(ground).grind;
	if (method === "moka") return ground[0].grindSize;
	return bestRated(ground)?.grindSize ?? null;
}

/** Highest-rated brew; the first wins ties, so pass them newest first. */
export function bestRated(brews: readonly Brews[]): Brews | null {
	return brews.reduce<Brews | null>(
		(a, b) => (!a || (b.overallRating ?? 0) > (a.overallRating ?? 0) ? b : a),
		null,
	);
}

/**
 * How much the bean is liked, 1 to 5. The verdict (or neutral, without one)
 * counts as two cups, so one lucky shot doesn't outrank a proven bean.
 */
export function likingScore(
	bean: Beans,
	glance: Pick<BeanGlance, "avgRating" | "ratedCount">,
): number {
	const verdict = VERDICT_SCORE[bean.status ?? ""] ?? NEUTRAL;
	const rated = (glance.avgRating ?? 0) * glance.ratedCount;
	return Number(
		((verdict * PRIOR_CUPS + rated) / (PRIOR_CUPS + glance.ratedCount)).toFixed(
			1,
		),
	);
}

/**
 * How much the coffee itself is liked. A bad cup can be the brewing's fault,
 * so a verdict on the bean decides alone; cups only stand in without one.
 */
export function beanLiking(
	bean: Beans,
	glance: Pick<BeanGlance, "avgRating" | "ratedCount">,
): number {
	return VERDICT_SCORE[bean.status ?? ""] ?? likingScore(bean, glance);
}

/** "4.5★", without a trailing ".0". */
export function starsLabel(rating: number): string {
	return `${Number(rating.toFixed(1))}★`;
}

function untriedWords(method: BrewMethod): string {
	return `not tried as ${methodConfig(method).label.toLowerCase()} yet`;
}

const capitalize = (text: string) =>
	text.charAt(0).toUpperCase() + text.slice(1);

function pickReason(
	bean: Beans,
	glance: BeanGlance,
	method: BrewMethod,
): string {
	const noun = method === "espresso" ? "shot" : "brew";
	const count = (n: number) => `${n} ${noun}${n === 1 ? "" : "s"}`;
	const verdict = verdictOption(bean.status)?.value;
	const liked =
		verdict === "Excellent"
			? "You love it"
			: verdict === "Good"
				? "You like it"
				: null;
	if (glance.avgRating != null)
		return glance.ratedCount === 1
			? `${starsLabel(glance.avgRating)}, one ${noun} rated`
			: `${starsLabel(glance.avgRating)} over ${count(glance.ratedCount)}`;
	const rest =
		glance.brewCount === 0
			? untriedWords(method)
			: `${count(glance.brewCount)}, not rated yet`;
	return liked ? `${liked}, ${rest}` : capitalize(rest);
}

/**
 * Orders the shelf and picks what to brew. Finished and disliked beans are
 * never picked; an untried bean always gets a place, so new bags come up.
 */
export function pickBeans(
	beans: readonly Beans[],
	brews: readonly Brews[],
	method: BrewMethod,
): BeanPicks {
	const entries = beans
		.map((bean) => {
			const glance = beanGlance(bean.id, brews, method);
			return { bean, glance, score: likingScore(bean, glance) };
		})
		.sort(
			(a, b) =>
				Number(Boolean(a.bean.finished)) - Number(Boolean(b.bean.finished)) ||
				b.score - a.score ||
				+(b.glance.lastBrewedAt ?? 0) - +(a.glance.lastBrewedAt ?? 0) ||
				b.bean.id - a.bean.id,
		);

	const candidates = entries.filter(
		({ bean, score }) =>
			!bean.finished && bean.status !== "Horrible" && score >= NEUTRAL,
	);
	const chosen = candidates.slice(0, PICK_LIMIT);
	const untried = candidates.find(({ glance }) => glance.brewCount === 0);
	if (untried && !chosen.includes(untried)) chosen[PICK_LIMIT - 1] = untried;

	return {
		method,
		picks: chosen.map(({ bean, glance }) => ({
			bean,
			glance,
			reason: pickReason(bean, glance, method),
			untried: glance.brewCount === 0,
		})),
		shelf: entries.map(({ bean }) => bean),
		glances: new Map(entries.map(({ glance }) => [glance.beanId, glance])),
	};
}
