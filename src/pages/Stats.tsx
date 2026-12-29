import type { ReactNode } from "react";
import { Link } from "react-router";
import RatingByGrind from "@/components/home/RatingByGrind";
import JournalPage from "@/components/layout/JournalPage";
import PageTitle from "@/components/layout/PageTitle";
import DialIns from "@/components/stats/DialIns";
import ShotTimingChart from "@/components/stats/ShotTimingChart";
import TasteTraits from "@/components/stats/TasteTraits";
import Notice from "@/components/ui/Notice";
import { useJournalStats } from "@/hooks/api/useJournalStats";
import { starsLabel } from "@/lib/beanPicks";
import { methodConfig } from "@/lib/brewMethods";
import {
	FIRM_COFFEES,
	type GrindRatings,
	type JournalStats,
	type ShotTiming,
	type Taste,
} from "@/lib/journalStats";
import type { Beans } from "@/types/BeanTypes";

const count = (n: number, one: string, many = `${one}s`) =>
	`${n} ${n === 1 ? one : many}`;

const listed = (names: string[]) =>
	new Intl.ListFormat("en", { type: "conjunction" }).format(names);

/** Coffees by name, each leading to its page. */
function BeanLinks({ beans }: { beans: { bean: Beans; cups?: number }[] }) {
	return beans.map(({ bean, cups = 1 }, index) => (
		<span key={bean.id}>
			{index > 0 && ", "}
			<Link to={`/beans/${bean.id}`} className="text-foreground">
				<span className="underline underline-offset-4">{bean.name}</span>
			</Link>
			{cups > 1 && ` (${cups})`}
		</span>
	));
}

/** A section opens with what was found; the drawing below shows why. */
function Section({
	label,
	finding,
	detail,
	next,
	children,
}: {
	label: string;
	finding: string;
	detail?: ReactNode;
	/** Something to do about it. */
	next?: string | null;
	children?: ReactNode;
}) {
	return (
		<section className="space-y-6" aria-label={label}>
			<div className="max-w-2xl space-y-1.5" data-grain-quiet>
				<p className="eyebrow">{label}</p>
				<h2 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">
					{finding}
				</h2>
				{detail && (
					<p className="text-base leading-relaxed text-ink-soft">{detail}</p>
				)}
				{next && (
					<p className="text-base leading-relaxed text-foreground">{next}</p>
				)}
			</div>
			{children}
		</section>
	);
}

function TasteSection({ taste }: { taste: Taste }) {
	const { coffees, byCups, countries, process, avoid, mainRoaster } = taste;
	const places = new Intl.ListFormat("en", { type: "disjunction" });
	return (
		<Section
			label="Taste"
			finding={
				countries.length > 0
					? `You like ${listed(countries)} most`
					: "No favourite country yet"
			}
			detail={
				<>
					{coffees < FIRM_COFFEES &&
						`Only ${count(coffees, "coffee")} so far, so take this as a hint until you reach about ${FIRM_COFFEES}. `}
					{process &&
						`The ${process.coffees.length} ${process.name.toLowerCase()} ones do best of all, at ${starsLabel(process.average)}. `}
					{avoid &&
						`Coffees with ${avoid.name.toLowerCase()} as their main note do worst, at ${starsLabel(avoid.average)}.`}
				</>
			}
			next={
				process
					? `For the next bag, look for another ${process.name.toLowerCase()} coffee.`
					: countries.length > 0 && mainRoaster
						? `For the next bag, try ${places.format(countries)} from another roaster. Most of your coffees are from ${mainRoaster}, so you can't tell the roaster from the country yet.`
						: null
			}
		>
			{byCups.length > 0 && (
				<p className="max-w-2xl text-base text-ink-soft" data-grain-quiet>
					Your verdict on the bean decides. {byCups.length} without one{" "}
					{byCups.length === 1 ? "goes" : "go"} by cup ratings:{" "}
					<BeanLinks beans={byCups.slice(0, 5).map((bean) => ({ bean }))} />
					{byCups.length > 5 && ` and ${byCups.length - 5} more`}
				</p>
			)}
			{taste.traits.length > 0 && <TasteTraits traits={taste.traits} />}
		</Section>
	);
}

function DialInSection({
	dialIns,
	usualCups,
}: Pick<JournalStats, "dialIns" | "usualCups">) {
	const reached = dialIns.filter(({ firstGood }) => firstGood != null).length;
	return (
		<Section
			label="Dialing in"
			finding={
				usualCups == null
					? "Every coffee, cup by cup"
					: `${reached} of ${dialIns.length} got to 4★, usually ${usualCups === 1 ? "on the first cup" : `by cup ${usualCups}`}`
			}
			detail="Each coffee counts once per brew method. Its cups run from first to latest."
		>
			<DialIns dialIns={dialIns} />
		</Section>
	);
}

function TimingSection({ timing }: { timing: ShotTiming }) {
	const { good, weaker, quicker, longer } = timing;
	return (
		<Section
			label="Espresso"
			finding={`Your good shots run ${good.min} to ${good.max} seconds`}
			detail={[
				`All ${good.count} shots with 4★ or more did.`,
				quicker &&
					`The ${quicker.count} quicker ones average ${starsLabel(quicker.average)}.`,
				longer &&
					`The ${longer.count} longer ones average ${starsLabel(longer.average)}.`,
				weaker > 0 &&
					`${count(weaker, "weaker shot")} ran that long too, so time alone doesn't make it good.`,
			]
				.filter(Boolean)
				.join(" ")}
		>
			<ShotTimingChart timing={timing} />
		</Section>
	);
}

function GrindSection({
	grinds: { method, points, best },
}: {
	grinds: GrindRatings;
}) {
	return (
		<Section
			label={methodConfig(method).label}
			finding={
				best ? `Grind ${best.grind} works best` : "No grind stands out yet"
			}
			detail={
				best &&
				`It averages ${starsLabel(best.average)} over ${count(best.cups, "cup")}.`
			}
		>
			<RatingByGrind points={points} />
		</Section>
	);
}

function Trend({ trend }: Pick<JournalStats, "trend">) {
	if (!trend) return null;
	const change = Number((trend.recent - trend.before).toFixed(1));
	return (
		<>
			{" "}
			The last ten you rated average {starsLabel(trend.recent)},{" "}
			{change === 0
				? "the same as before."
				: `${change > 0 ? "up" : "down"} from ${starsLabel(trend.before)}.`}
		</>
	);
}

/** What the whole journal has to say, each finding with its evidence. */
export default function Stats() {
	const stats = useJournalStats();
	if (stats === undefined) return null;
	if (stats === null)
		return (
			<JournalPage className="space-y-8">
				<PageTitle>Stats</PageTitle>
				<Notice
					title="Nothing to count yet"
					body="Log and rate a few cups and this page starts to talk."
					to="/log/brew"
					action="Log a brew"
				/>
			</JournalPage>
		);
	const { unrated, timing } = stats;
	const missing = unrated.reduce((sum, { cups }) => sum + cups, 0);
	return (
		<JournalPage className="space-y-14">
			<div className="space-y-3">
				<PageTitle>Stats</PageTitle>
				<p
					className="max-w-2xl text-base leading-relaxed text-ink-soft"
					data-grain-quiet
				>
					{count(stats.cups, "cup")} since{" "}
					{stats.since.toLocaleDateString(undefined, {
						month: "long",
						day: "numeric",
						year: "numeric",
					})}
					.<Trend trend={stats.trend} />
				</p>
				{missing > 0 && (
					<p
						className="max-w-2xl text-base leading-relaxed text-ink-soft"
						data-grain-quiet
					>
						{count(missing, "cup")} without a rating:{" "}
						<BeanLinks beans={unrated.slice(0, 5)} />
						{unrated.length > 5 && ` and ${unrated.length - 5} more coffees`}
					</p>
				)}
			</div>
			{stats.taste.coffees > 0 && <TasteSection taste={stats.taste} />}
			{stats.dialIns.length > 0 && (
				<DialInSection dialIns={stats.dialIns} usualCups={stats.usualCups} />
			)}
			{timing && <TimingSection timing={timing} />}
			{stats.grinds.map((grinds) => (
				<GrindSection key={grinds.method} grinds={grinds} />
			))}
		</JournalPage>
	);
}
