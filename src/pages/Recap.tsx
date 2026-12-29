import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import JournalCloth from "@/components/home/JournalCloth";
import JournalPage from "@/components/layout/JournalPage";
import { CoffeeBag } from "@/components/library/PackingTable";
import { MethodIcon } from "@/components/method/MethodMarks";
import CupMonths from "@/components/recap/CupMonths";
import Notice from "@/components/ui/Notice";
import { useAllBeans } from "@/hooks/api/useBeans";
import { useRecap } from "@/hooks/api/useRecap";
import { starsLabel } from "@/lib/beanPicks";
import { recipeLine } from "@/lib/brewFormat";
import { methodConfig } from "@/lib/brewMethods";
import type { Recap as RecapData, RecapBean } from "@/lib/recap";

const MAX_BEST = 5;

const count = (n: number, one: string, many = `${one}s`) =>
	`${n} ${n === 1 ? one : many}`;

const weight = (grams: number) =>
	grams < 1000
		? `${Math.round(grams)} g`
		: `${Number((grams / 1000).toFixed(1))} kg`;

const day = (date: Date) =>
	date.toLocaleDateString(undefined, { month: "long", day: "numeric" });

/** 0 is Sunday; January 7, 2024 was one. */
const weekdayName = (weekday: number) =>
	new Date(2024, 0, 7 + weekday).toLocaleDateString(undefined, {
		weekday: "long",
	});

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="space-y-5">
			<h2 className="font-display text-3xl text-foreground" data-grain-quiet>
				{title}
			</h2>
			{children}
		</section>
	);
}

function Coffee({ title, entry }: { title: string; entry: RecapBean }) {
	return (
		<Link
			to={`/beans/${entry.bean.id}`}
			className="group flex min-w-0 items-center gap-4 sm:gap-6"
		>
			<span className="bean-portrait !w-28 shrink-0 sm:!w-36" aria-hidden>
				<CoffeeBag coffee={entry.bean} />
			</span>
			<span className="min-w-0">
				<span className="eyebrow block">{title}</span>
				<span className="block break-words font-display text-2xl font-semibold leading-tight text-foreground sm:text-3xl">
					<span className="word-link plain">{entry.bean.name}</span>
				</span>
				<span className="mt-1 block text-[15px] text-ink-soft">
					{starsLabel(entry.average)} over {count(entry.rated, "rated cup")}
				</span>
			</span>
		</Link>
	);
}

function Countries({ countries }: Pick<RecapData, "countries">) {
	const most = countries[0].cups;
	return (
		<ul className="space-y-3">
			{countries.map(({ name, cups }) => (
				<li
					key={name}
					className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] items-center gap-4 text-[15px] sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]"
				>
					<span className="break-words text-foreground">{name}</span>
					<span className="flex items-center gap-3">
						<span
							className="h-2.5 bg-dye-deep"
							style={{ width: `calc(${cups / most} * (100% - 4.5rem))` }}
							aria-hidden
						/>
						<span className="shrink-0 font-data text-sm text-ink-soft">
							{count(cups, "cup")}
						</span>
					</span>
				</li>
			))}
		</ul>
	);
}

function RecapBody({ recap }: { recap: RecapData }) {
	const beans = new Map(useAllBeans().map((bean) => [bean.id, bean]));
	const { favourite, hardest, best, countries, weekday, methods } = recap;
	const at = recap.years.indexOf(recap.year);
	const [before, after] = [recap.years[at - 1], recap.years[at + 1]];
	return (
		<>
			<Section title="Every cup">
				<CupMonths months={recap.months} beans={beans} />
			</Section>

			{(favourite || hardest) && (
				<div className="grid gap-8 border-y border-line py-8 sm:grid-cols-2">
					{favourite && <Coffee title="Coffee of the year" entry={favourite} />}
					{hardest && <Coffee title="Hardest to get right" entry={hardest} />}
				</div>
			)}

			{best && (
				<Section
					title={
						best.brews.length === 1
							? `The ${best.rating}★ cup`
							: `The ${best.rating}★ cups`
					}
				>
					<ul className="divide-y divide-line border-y border-line bg-paper">
						{best.brews.slice(0, MAX_BEST).map((brew) => (
							<li key={brew.id} className="flex items-center gap-4 px-1 py-3">
								<MethodIcon method={brew.method} className="size-7" />
								<span className="min-w-0">
									<span className="block break-words font-display text-xl font-semibold leading-snug text-foreground">
										{(brew.beanId != null && beans.get(brew.beanId)?.name) ||
											"Deleted bean"}
									</span>
									<span className="block text-sm text-ink-soft">
										{day(brew.date)} · {recipeLine(brew)}
									</span>
								</span>
							</li>
						))}
					</ul>
					{best.brews.length > MAX_BEST && (
						<p className="text-sm text-ink-soft">
							and {best.brews.length - MAX_BEST} more
						</p>
					)}
				</Section>
			)}

			<div className="grid gap-10 md:grid-cols-2">
				{countries.length > 0 && (
					<Section title="Where it grew">
						<Countries countries={countries} />
					</Section>
				)}
				<Section title="How you brewed">
					<ul className="space-y-3 text-[15px] text-foreground">
						{methods.map(({ method, cups }) => (
							<li key={method} className="flex items-center gap-3">
								<MethodIcon method={method} label={false} className="size-6" />
								{count(cups, "cup")} of{" "}
								{methodConfig(method).label.toLowerCase()}
							</li>
						))}
					</ul>
					{weekday && (
						<p className="text-[15px] text-ink-soft">
							{weekdayName(weekday.day)} is your coffee day: {weekday.cups} of{" "}
							{recap.cups} cups.
						</p>
					)}
				</Section>
			</div>

			{(before || after) && (
				<nav
					aria-label="Other years"
					className="flex justify-between border-t border-line pt-4"
				>
					{before && (
						<Link
							to={`/recap/${before}`}
							className="inline-flex min-h-11 items-center gap-2"
						>
							<ArrowLeft className="size-4" aria-hidden /> {before}
						</Link>
					)}
					{after && (
						<Link
							to={`/recap/${after}`}
							className="ml-auto inline-flex min-h-11 items-center gap-2"
						>
							{after} <ArrowRight className="size-4" aria-hidden />
						</Link>
					)}
				</nav>
			)}
		</>
	);
}

/** A year of coffee on one page. */
export default function Recap() {
	const thisYear = new Date().getFullYear();
	const param = useParams().year ?? "";
	const year = /^\d{4}$/.test(param) ? Number(param) : thisYear;
	const recap = useRecap(year);

	if (recap === undefined) return null;
	if (recap === null)
		return (
			<JournalPage>
				<Notice
					title={`Nothing brewed in ${year}`}
					body="A recap needs at least one cup."
					to="/history"
					action="Open History"
				/>
			</JournalPage>
		);
	return (
		<JournalPage className="space-y-12">
			<JournalCloth>
				<p className="text-[15px] font-medium text-ink-soft">
					{day(recap.first)} to{" "}
					{recap.year === thisYear ? "today" : day(recap.last)}
				</p>
				<h1 className="mt-1 font-display text-[clamp(2.1rem,11vw,3.5rem)] leading-[1.05] text-foreground sm:text-[3.5rem] lg:text-[4.25rem]">
					{recap.year} in coffee
				</h1>
				<p className="mt-1.5 text-base text-ink-soft sm:mt-3">
					{[
						count(recap.cups, "cup"),
						count(recap.coffees, "coffee"),
						recap.grams > 0 &&
							`${recap.allWeighed ? "" : "at least "}${weight(recap.grams)} of beans`,
					]
						.filter(Boolean)
						.join(", ")}
					.
				</p>
			</JournalCloth>
			<RecapBody recap={recap} />
		</JournalPage>
	);
}
