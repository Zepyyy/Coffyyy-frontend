/** One year of the journal, added up. Pure functions over beans and brews. */
import { BREW_METHODS } from "@/lib/brewMethods";
import { likingScore } from "@/lib/beanPicks";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod, Brews } from "@/types/BrewTypes";

/** A coffee and what its cups were rated that year. */
export type RecapBean = {
	bean: Beans;
	cups: number;
	rated: number;
	average: number;
};

export type RecapMonth = {
	/** 0 is January. */
	month: number;
	/** Best cups first, unrated last. */
	brews: Brews[];
	average: number | null;
};

export type Recap = {
	year: number;
	/** Every year with a brew, oldest first. */
	years: number[];
	cups: number;
	coffees: number;
	/** Dry coffee, in grams, of the cups whose dose was weighed. */
	grams: number;
	/** Every cup's dose was weighed, so `grams` is the whole year. */
	allWeighed: boolean;
	first: Date;
	last: Date;
	methods: Array<{ method: BrewMethod; cups: number }>;
	/** From the first month with a brew to the last. */
	months: RecapMonth[];
	/** Needs two rated cups; one is luck. */
	favourite: RecapBean | null;
	/** The coffee whose cups rated worst, when that was below "fine". */
	hardest: RecapBean | null;
	/** The highest-rated cups, latest first. */
	best: { rating: number; brews: Brews[] } | null;
	countries: Array<{ name: string; cups: number }>;
	/** The day most cups fell on, when it stands out. 0 is Sunday. */
	weekday: { day: number; cups: number } | null;
};

const MIN_RATED = 2;
const FINE = 3;

const mean = (values: number[]) =>
	values.length > 0
		? values.reduce((sum, value) => sum + value, 0) / values.length
		: null;

const ratings = (brews: readonly Brews[]) =>
	brews.flatMap(({ overallRating }) =>
		overallRating == null ? [] : [overallRating],
	);

function countBy<T, K>(items: readonly T[], key: (item: T) => K) {
	const counts = new Map<K, number>();
	for (const item of items)
		counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
	return [...counts].sort((a, b) => b[1] - a[1]);
}

/** Home offers a recap from December, and all through January. */
export function recapSeason(now: Date): number | null {
	if (now.getMonth() === 11) return now.getFullYear();
	return now.getMonth() === 0 ? now.getFullYear() - 1 : null;
}

/** Null when nothing was brewed that year. */
export function buildRecap(
	year: number,
	beans: readonly Beans[],
	allBrews: readonly Brews[],
): Recap | null {
	// Rows can hold a date as text, from an early backup.
	const dated = allBrews.map((brew) => ({
		...brew,
		date: new Date(brew.date),
	}));
	const brews = dated
		.filter(({ date }) => date.getFullYear() === year)
		.sort((a, b) => +b.date - +a.date);
	if (brews.length === 0) return null;

	const beanById = new Map(beans.map((bean) => [bean.id, bean]));
	const brewed = countBy(
		brews.filter(({ beanId }) => beanId != null),
		({ beanId }) => beanId as number,
	);
	const judged = brewed.flatMap(([id, cups]): RecapBean[] => {
		const bean = beanById.get(id);
		const rated = ratings(brews.filter(({ beanId }) => beanId === id));
		const average = mean(rated);
		if (!bean || average == null || rated.length < MIN_RATED) return [];
		return [{ bean, cups, rated: rated.length, average }];
	});
	const liking = ({ bean, average, rated }: RecapBean) =>
		likingScore(bean, { avgRating: average, ratedCount: rated });
	const favourite =
		[...judged].sort(
			(a, b) => liking(b) - liking(a) || b.average - a.average,
		)[0] ?? null;
	const lowest = [...judged].sort((a, b) => a.average - b.average)[0];
	const top = Math.max(...ratings(brews));
	const first = brews[brews.length - 1].date;
	const last = brews[0].date;
	const [day, dayCups] = countBy(brews, ({ date }) => date.getDay())[0];

	return {
		year,
		years: [...new Set(dated.map(({ date }) => date.getFullYear()))]
			.filter(Number.isFinite)
			.sort((a, b) => a - b),
		cups: brews.length,
		coffees: brewed.length,
		grams: brews.reduce((sum, brew) => sum + (brew.beanWeight || 0), 0),
		allWeighed: brews.every((brew) => brew.beanWeight > 0),
		first,
		last,
		methods: BREW_METHODS.map((method) => ({
			method,
			cups: brews.filter((brew) => brew.method === method).length,
		}))
			.filter(({ cups }) => cups > 0)
			.sort((a, b) => b.cups - a.cups),
		months: Array.from(
			{ length: last.getMonth() - first.getMonth() + 1 },
			(_, index) => {
				const month = first.getMonth() + index;
				const own = brews.filter(({ date }) => date.getMonth() === month);
				return {
					month,
					brews: [...own].sort(
						(a, b) => (b.overallRating ?? 0) - (a.overallRating ?? 0),
					),
					average: mean(ratings(own)),
				};
			},
		),
		favourite,
		hardest:
			lowest && lowest !== favourite && lowest.average < FINE ? lowest : null,
		best:
			top >= 4
				? {
						rating: top,
						brews: brews.filter(({ overallRating }) => overallRating === top),
					}
				: null,
		countries: countBy(
			brews.flatMap(({ beanId }) =>
				beanId == null ? [] : (beanById.get(beanId)?.origin ?? []),
			),
			(country) => country,
		).map(([name, cups]) => ({ name, cups })),
		weekday:
			brews.length >= 10 && dayCups / brews.length >= 0.3
				? { day, cups: dayCups }
				: null,
	};
}
