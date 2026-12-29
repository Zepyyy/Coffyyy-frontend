/**
 * What the whole journal says about taste, dialing in and good cups. Pure
 * functions over beans and brews; anything too thin to back comes out null.
 */
import { beanLiking } from "@/lib/beanPicks";
import { BREW_METHODS } from "@/lib/brewMethods";
import { adviseShot } from "@/lib/espresso";
import { newestFirst, parseExtractionTime } from "@/lib/utils";
import { verdictOption } from "@/lib/verdict";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod, Brews } from "@/types/BrewTypes";

const GOOD = 4;
const FINE = 3;
/** Fewer coffees than this and taste is a hint, not a pattern. */
export const FIRM_COFFEES = 15;
/** One coffee says nothing about its country. */
const MIN_COFFEES = 2;
const LIKED = 3.5;
/** Averages this close share the lead. */
const TIE = 0.3;
const TREND_CUPS = 10;
const TREND_BEFORE = 5;
const MIN_GOOD_SHOTS = 3;
/** Stars a grind must lead by; less is luck. */
const GRIND_LEAD = 0.2;

const mean = (values: readonly number[]) =>
	values.reduce((sum, value) => sum + value, 0) / values.length;

function median(values: readonly number[]) {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2
		? sorted[middle]
		: Math.ceil((sorted[middle - 1] + sorted[middle]) / 2);
}

type RatedBrew = Brews & { overallRating: number };
const isRated = (brew: Brews): brew is RatedBrew => brew.overallRating != null;

// Taste

/** A coffee you gave a verdict or rated a cup of. */
export type JudgedCoffee = { bean: Beans; liking: number };
export type TasteGroup = {
	name: string;
	/** Best liked first. */
	coffees: JudgedCoffee[];
	average: number;
};
export type TasteTrait = {
	id: "country" | "note" | "process" | "roaster";
	/** Seen in two coffees or more, best liked first. */
	groups: TasteGroup[];
	/** Seen in one coffee only. */
	once: string[];
};
export type Taste = {
	coffees: number;
	/** Coffees without a verdict, judged by their cups instead. */
	byCups: Beans[];
	traits: TasteTrait[];
	/** Countries that lead, when they are liked. */
	countries: string[];
	/** A process you like more than any country. */
	process: TasteGroup | null;
	/** The note that lets you down most. */
	avoid: TasteGroup | null;
	/** The roaster of most of your coffees, which hides what others would do. */
	mainRoaster: string | null;
};

const TRAITS: Record<TasteTrait["id"], (bean: Beans) => string[]> = {
	country: (bean) => bean.origin ?? [],
	note: (bean) => [bean.dominantNote],
	process: (bean) => bean.process ?? [],
	roaster: (bean) => [bean.brand],
};

function tasteTrait(id: TasteTrait["id"], judged: JudgedCoffee[]): TasteTrait {
	const byName = new Map<string, { name: string; coffees: JudgedCoffee[] }>();
	for (const coffee of judged) {
		const names = TRAITS[id](coffee.bean).map((name) => name?.trim());
		for (const key of new Set(names.map((name) => name?.toLowerCase()))) {
			if (!key) continue;
			const name = names.find((n) => n?.toLowerCase() === key) ?? key;
			const group = byName.get(key) ?? { name, coffees: [] };
			group.coffees.push(coffee);
			byName.set(key, group);
		}
	}
	const all = [...byName.values()];
	return {
		id,
		groups: all
			.filter(({ coffees }) => coffees.length >= MIN_COFFEES)
			.map(({ name, coffees }) => ({
				name,
				coffees: [...coffees].sort((a, b) => b.liking - a.liking),
				average: mean(coffees.map(({ liking }) => liking)),
			}))
			.sort(
				(a, b) => b.average - a.average || b.coffees.length - a.coffees.length,
			),
		once: all
			.filter(({ coffees }) => coffees.length < MIN_COFFEES)
			.map(({ name }) => name),
	};
}

function buildTaste(beans: readonly Beans[], brews: readonly Brews[]): Taste {
	const judged = beans.flatMap((bean): JudgedCoffee[] => {
		const ratings = brews
			.filter(({ beanId }) => beanId === bean.id)
			.filter(isRated)
			.map(({ overallRating }) => overallRating);
		if (ratings.length === 0 && !verdictOption(bean.status)) return [];
		return [
			{
				bean,
				liking: beanLiking(bean, {
					ratedCount: ratings.length,
					avgRating: ratings.length > 0 ? mean(ratings) : null,
				}),
			},
		];
	});
	const [country, note, process, roaster] = (
		["country", "note", "process", "roaster"] as const
	).map((id) => tasteTrait(id, judged));
	const lead = country.groups[0]?.average ?? 0;
	const lowestNote = note.groups.at(-1);
	const biggest = [...roaster.groups].sort(
		(a, b) => b.coffees.length - a.coffees.length,
	)[0];
	return {
		coffees: judged.length,
		byCups: judged
			.map(({ bean }) => bean)
			.filter(({ status }) => !verdictOption(status)),
		traits: [country, note, process, roaster].filter(
			({ groups }) => groups.length > 0,
		),
		countries: country.groups
			.filter(({ average }) => average >= LIKED && lead - average <= TIE)
			.map(({ name }) => name),
		process:
			process.groups[0]?.average >= LIKED &&
			process.groups[0].average - lead > TIE
				? process.groups[0]
				: null,
		avoid: lowestNote && lowestNote.average < FINE ? lowestNote : null,
		mainRoaster:
			biggest && biggest.coffees.length > judged.length / 2
				? biggest.name
				: null,
	};
}

// Dialing in

/** One coffee brewed one way, cup by cup. */
export type DialIn = {
	bean: Beans;
	method: BrewMethod;
	/** Oldest first. */
	cups: Brews[];
	/** Which cup first got 4★, counted from 1. */
	firstGood: number | null;
	/** Dry coffee up to and including that cup; null when one wasn't weighed. */
	gramsToGood: number | null;
	best: RatedBrew | null;
	/** What to change next, when the last shot wasn't good yet. */
	next: string | null;
	/** Called Meh or Not for me, and then the last rated cup got 4★ or more. */
	rethink: boolean;
};

function buildDialIns(
	beans: readonly Beans[],
	brews: readonly Brews[],
): DialIn[] {
	return beans
		.flatMap((bean) => {
			const own = brews
				.filter(({ beanId }) => beanId === bean.id)
				.sort(newestFirst);
			const lastRated = own.find(isRated);
			const doubted = bean.status === "Mid" || bean.status === "Horrible";
			return BREW_METHODS.flatMap((method): DialIn[] => {
				const newest = own.filter((brew) => brew.method === method);
				if (newest.length === 0) return [];
				const cups = [...newest].reverse();
				const at = cups.findIndex(
					({ overallRating }) => (overallRating ?? 0) >= GOOD,
				);
				const good = (newest[0].overallRating ?? 0) >= GOOD;
				const ground = newest.filter(({ grindSize }) => grindSize);
				const advice =
					method === "espresso" && !bean.finished && !good && ground.length > 0
						? adviseShot(ground)
						: null;
				return [
					{
						bean,
						method,
						cups,
						firstGood: at < 0 ? null : at + 1,
						gramsToGood:
							at < 0 || cups.slice(0, at + 1).some((cup) => !cup.beanWeight)
								? null
								: cups
										.slice(0, at + 1)
										.reduce((sum, cup) => sum + cup.beanWeight, 0),
						best: newest
							.filter(isRated)
							.reduce<RatedBrew | null>(
								(a, b) => (!a || b.overallRating > a.overallRating ? b : a),
								null,
							),
						next: advice && advice.kind !== "keep" ? advice.headline : null,
						rethink:
							doubted &&
							lastRated != null &&
							lastRated.method === method &&
							lastRated.overallRating >= GOOD,
					},
				];
			});
		})
		.sort((a, b) =>
			newestFirst(a.cups[a.cups.length - 1], b.cups[b.cups.length - 1]),
		);
}

// Good cups

export type TimedShot = { brew: RatedBrew; seconds: number };
export type ShotTiming = {
	shots: TimedShot[];
	/** Where every 4★ and 5★ shot fell. */
	good: { min: number; max: number; count: number };
	/** Shots that ran as long and still got 3★ or less. */
	weaker: number;
	/** Shots quicker than any good one; needs two. */
	quicker: { count: number; average: number } | null;
	/** Shots longer than any good one; needs two. */
	longer: { count: number; average: number } | null;
};

function buildShotTiming(brews: readonly Brews[]): ShotTiming | null {
	const shots = brews
		.filter(({ method }) => method === "espresso")
		.filter(isRated)
		.flatMap((brew): TimedShot[] => {
			const seconds = parseExtractionTime(brew.extractionTime);
			return seconds != null && Number.isFinite(seconds) && seconds > 0
				? [{ brew, seconds }]
				: [];
		});
	const good = shots.filter(({ brew }) => brew.overallRating >= GOOD);
	if (good.length < MIN_GOOD_SHOTS) return null;
	const min = Math.min(...good.map(({ seconds }) => seconds));
	const max = Math.max(...good.map(({ seconds }) => seconds));
	const outside = (own: TimedShot[]) =>
		own.length < 2
			? null
			: {
					count: own.length,
					average: mean(own.map(({ brew }) => brew.overallRating)),
				};
	return {
		shots,
		good: { min, max, count: good.length },
		weaker: shots.filter(
			({ brew, seconds }) =>
				brew.overallRating < GOOD && seconds >= min && seconds <= max,
		).length,
		quicker: outside(shots.filter(({ seconds }) => seconds < min)),
		longer: outside(shots.filter(({ seconds }) => seconds > max)),
	};
}

export type GrindRatings = {
	method: BrewMethod;
	points: Array<{ grindSize: number; rating: number }>;
	/** The best-rated grind; null when nothing stands out. */
	best: { grind: number; average: number; cups: number } | null;
};

function buildGrindRatings(
	brews: readonly Brews[],
	method: BrewMethod,
): GrindRatings | null {
	const points = brews
		.filter((brew) => brew.method === method && brew.grindSize)
		.filter(isRated)
		.map((brew) => ({
			grindSize: brew.grindSize,
			rating: brew.overallRating,
		}));
	const grinds = [...new Set(points.map(({ grindSize }) => grindSize))].map(
		(grind) => {
			const own = points.filter(({ grindSize }) => grindSize === grind);
			return {
				grind,
				cups: own.length,
				average: mean(own.map(({ rating }) => rating)),
			};
		},
	);
	if (grinds.length < 2) return null;
	const [first, second] = grinds
		.filter(({ cups }) => cups >= 2)
		.sort((a, b) => b.average - a.average);
	return {
		method,
		points,
		best:
			first &&
			first.average >= LIKED &&
			first.average - (second?.average ?? 0) >= GRIND_LEAD
				? first
				: null,
	};
}

export type JournalStats = {
	cups: number;
	since: Date;
	/** The last ten rated cups against every one before. */
	trend: { recent: number; before: number } | null;
	/** Cups without a rating, by coffee, most first. */
	unrated: Array<{ bean: Beans; cups: number }>;
	taste: Taste;
	dialIns: DialIn[];
	/** The usual number of cups to a first 4★; null until three coffees did. */
	usualCups: number | null;
	timing: ShotTiming | null;
	grinds: GrindRatings[];
};

/** Null for a journal without brews. */
export function buildJournalStats(
	beans: readonly Beans[],
	allBrews: readonly Brews[],
): JournalStats | null {
	// Rows can hold a date as text, from an early backup.
	const brews = allBrews
		.map((brew) => ({ ...brew, date: new Date(brew.date) }))
		.sort(newestFirst);
	if (brews.length === 0) return null;

	const ratings = brews.filter(isRated).map((brew) => brew.overallRating);
	const dialIns = buildDialIns(beans, brews);
	const reached = dialIns.flatMap(({ firstGood }) => firstGood ?? []);
	return {
		cups: brews.length,
		since: brews[brews.length - 1].date,
		trend:
			ratings.length >= TREND_CUPS + TREND_BEFORE
				? {
						recent: mean(ratings.slice(0, TREND_CUPS)),
						before: mean(ratings.slice(TREND_CUPS)),
					}
				: null,
		unrated: beans
			.map((bean) => ({
				bean,
				cups: brews.filter((brew) => brew.beanId === bean.id && !isRated(brew))
					.length,
			}))
			.filter(({ cups }) => cups > 0)
			.sort((a, b) => b.cups - a.cups),
		taste: buildTaste(beans, brews),
		dialIns,
		usualCups: reached.length >= 3 ? median(reached) : null,
		timing: buildShotTiming(brews),
		grinds: BREW_METHODS.filter((method) => method !== "espresso").flatMap(
			(method) => buildGrindRatings(brews, method) ?? [],
		),
	};
}
