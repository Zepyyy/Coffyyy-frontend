import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import Panorama from "@/components/grain/Panorama";
import MethodEngraving from "@/components/method/MethodEngraving";
import { MethodIcon } from "@/components/method/MethodMarks";
import { useTheme } from "@/contexts/ThemeContext";
import { useRecipes } from "@/hooks/api/useRecipes";
import { isPanorama } from "@/components/grain/creatures";
import { useActiveBackground } from "@/components/grain/useActiveBackground";
import JournalPage from "@/components/layout/JournalPage";
import { readBrewSelection } from "@/components/log/brewSelection";
import BeanShelf from "@/components/home/BeanShelf";
import JournalCloth from "@/components/home/JournalCloth";
import JournalGreeting from "@/components/home/JournalGreeting";
import PendingTasting from "@/components/home/PendingTasting";
import Notice from "@/components/ui/Notice";
import { useBeanPicks } from "@/hooks/api/useBeanPicks";
import { useLoadedBeans } from "@/hooks/api/useBeans";
import { useLatestUnratedBrew, useRecentBrews } from "@/hooks/api/useBrews";
import { useCupsIn } from "@/hooks/api/useRecap";
import { readSession } from "@/components/log/brewSession";
import { readShotSession } from "@/components/log/shotSession";
import { recapSeason } from "@/lib/recap";
import {
	dismissFeedbackBrew,
	getDismissedFeedbackBrewIds,
} from "@/lib/feedbackDismiss";
import type { BrewMethod } from "@/types/BrewTypes";

const COVER_ACTION: Record<BrewMethod, string> = {
	espresso: "Pull a shot",
	"pour-over": "Pour-over guide",
	moka: "Brew a moka",
};

function greetingForHour(hour: number) {
	if (hour < 5) return "Up late?";
	if (hour < 12) return "Good morning.";
	if (hour < 18) return "Good afternoon.";
	return "Good evening.";
}

/** One honest line about where the journal stands today. */
function dailyLine(
	recentBrews: Array<{ id: number; date: Date | string }>,
	beanCount: number,
): string {
	if (beanCount === 0) return "Start the journal — add your first bean.";
	const startOfToday = new Date();
	startOfToday.setHours(0, 0, 0, 0);
	const todayCount = recentBrews.filter(
		(b) => new Date(b.date).getTime() >= startOfToday.getTime(),
	).length;
	if (todayCount > 0)
		return `${todayCount} brew${todayCount === 1 ? "" : "s"} in the book today.`;
	if (recentBrews.length === 0) return "The first brew of the story.";
	const last = new Date(recentBrews[0].date);
	const yesterday = new Date(startOfToday);
	yesterday.setDate(yesterday.getDate() - 1);
	if (last.getTime() >= yesterday.getTime())
		return "Yesterday's brew is in the book. Today's?";
	const days = Math.max(
		1,
		Math.round(
			(+startOfToday - +new Date(last).setHours(0, 0, 0, 0)) / 86_400_000,
		),
	);
	return `It's been ${days} days since the last brew.`;
}

export default function Home() {
	const [searchParams] = useSearchParams();
	// The bean open below is the one about to be brewed.
	const beanParam = Number(searchParams.get("bean")) || null;
	const loadedBrews = useRecentBrews(20);
	const loadedBeans = useLoadedBeans();
	const loaded = loadedBrews != null && loadedBeans != null;
	const recentBrews = loadedBrews ?? [];
	const allBeans = loadedBeans ?? [];
	const beanMap = new Map(allBeans.map((b) => [b.id, b]));
	const [dismissedBrewIds, setDismissedBrewIds] = useState<number[]>(() =>
		getDismissedFeedbackBrewIds(),
	);
	const unratedBrew = useLatestUnratedBrew(dismissedBrewIds);

	const isEmpty = loaded && recentBrews.length === 0 && allBeans.length === 0;

	const pendingRating =
		unratedBrew && !dismissedBrewIds.includes(unratedBrew.id)
			? unratedBrew
			: null;

	function dismissFeedback(id: number) {
		dismissFeedbackBrew(id);
		setDismissedBrewIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
	}

	const recipes = useRecipes();
	const lastUse = recentBrews.find(
		(b) => b.recipeId && (!beanParam || b.beanId === beanParam),
	);
	const lastRecipe = recipes.find(
		(r) =>
			r.id === lastUse?.recipeId &&
			(!beanParam || !r.beanId || r.beanId === beanParam),
	);
	// Keeps its line empty, not wrong, while the journal loads.
	const status = loaded ? dailyLine(recentBrews, allBeans.length) : "\u00a0";
	const beanQuery = beanParam ? `&bean=${beanParam}` : "";
	const recipeBean = beanParam ?? lastUse?.beanId;
	const [remembered] = useState(() => readBrewSelection().method);
	const [openBrew] = useState(() => {
		const v60 = readSession();
		if (v60)
			return {
				bean: v60.bean,
				status: v60.actuals ? "V60 not saved yet" : "V60 running",
				action: v60.actuals ? "Finish it" : "Open",
			};
		const shot = readShotSession();
		return (
			shot && {
				bean: shot.bean,
				status: shot.result ? "Shot not saved yet" : "Shot running",
				action: shot.result ? "Finish it" : "Open",
			}
		);
	});
	const beanPicks = useBeanPicks(remembered);
	const method = beanPicks?.method ?? remembered ?? "espresso";
	const brewLink = (to: BrewMethod) => `/log/brew?method=${to}${beanQuery}`;
	const otherMethod = method === "pour-over" ? "espresso" : "pour-over";
	const now = new Date();
	const recapYear = recapSeason(now);
	const recapCups = useCupsIn(recapYear);
	const background = useActiveBackground();
	const { look } = useTheme();
	// Painted backgrounds belong to the original look; the others open on cloth.
	const original = look === "original";
	const panorama = original && isPanorama(background.id) ? background.id : null;
	const today = now.toLocaleDateString(undefined, {
		weekday: "long",
		month: "long",
		day: "numeric",
	});

	return (
		<>
			{panorama && (
				<section className="journal-cover">
					<Panorama cover scene={panorama} animated={background.animated} />
					<div className="journal-page cover-copy">
						<p className="text-sm">{today}</p>
						<h1>{greetingForHour(now.getHours())}</h1>
						<p className="text-sm">{status}</p>
						<div className="cover-actions">
							<Link to={brewLink(method)}>
								<MethodEngraving method={method} className="size-6" />
								{COVER_ACTION[method]}
							</Link>
							<Link className="!text-inherit" to={brewLink(otherMethod)}>
								{COVER_ACTION[otherMethod]}
							</Link>
						</div>
					</div>
				</section>
			)}
			<JournalPage className="space-y-9 sm:space-y-12 original:space-y-8 original:sm:space-y-10">
				{/* The journal opens by talking to you */}
				{original && !panorama && (
					<JournalGreeting
						today={today}
						greeting={greetingForHour(now.getHours())}
						status={status}
						action={{ to: brewLink(method), label: COVER_ACTION[method] }}
						other={{
							to: brewLink(otherMethod),
							label: COVER_ACTION[otherMethod],
						}}
					/>
				)}
				{!original && (
					<JournalCloth animated={background.animated}>
						<p className="text-[15px] font-medium text-ink-soft">{today}</p>
						<h1 className="mt-1 whitespace-nowrap font-display text-[clamp(2.1rem,11vw,3.5rem)] leading-[1.05] text-foreground sm:text-[3.5rem] lg:text-[4.25rem]">
							{greetingForHour(now.getHours())}
						</h1>
						<p className="mt-1.5 text-base text-ink-soft sm:mt-3">{status}</p>
						<div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-7 sm:gap-x-7">
							<Link
								to={brewLink(method)}
								className="cloth-key linen-key h-13 px-4 text-xl sm:h-14 sm:px-6"
							>
								<MethodEngraving method={method} className="size-7" />
								{COVER_ACTION[method]}
							</Link>
							<Link
								className="group inline-flex min-h-11 items-center text-[15px] font-medium"
								to={brewLink(otherMethod)}
							>
								<span className="word-link">{COVER_ACTION[otherMethod]}</span>
							</Link>
						</div>
					</JournalCloth>
				)}
				{lastRecipe && (
					<Link
						className="group -mt-2 inline-flex min-h-11 min-w-0 items-center gap-2.5 text-[15px] [overflow-wrap:anywhere]"
						to={`/log/brew?recipe=${lastRecipe.id}${recipeBean ? `&bean=${recipeBean}` : ""}`}
					>
						<MethodIcon
							method={lastRecipe.method}
							label={false}
							className="size-6"
						/>
						<span className="word-link plain">
							Brew {lastRecipe.name} again
						</span>
					</Link>
				)}

				{/* A brew started but never saved: easy to leave behind */}
				{openBrew && (
					<Link
						to="/log/brew"
						className="grain-glass key-line group flex min-h-14 items-center justify-between gap-4 border border-line-strong px-4 py-3"
					>
						<span className="min-w-0">
							<span className="eyebrow block">{openBrew.status}</span>
							<span className="block truncate font-display text-xl">
								{openBrew.bean}
							</span>
						</span>
						<span className="flex shrink-0 items-center gap-2 font-sans text-sm text-ink-soft group-hover:text-foreground">
							{openBrew.action}
						</span>
					</Link>
				)}

				{/* Taste feedback for the latest brew that still needs notes */}
				{pendingRating && (
					<div className="rise">
						<PendingTasting
							key={pendingRating.id}
							brew={pendingRating}
							bean={
								pendingRating.beanId != null
									? (beanMap.get(pendingRating.beanId) ?? null)
									: null
							}
							onSaved={() => dismissFeedback(pendingRating.id)}
							onDismiss={() => dismissFeedback(pendingRating.id)}
						/>
					</div>
				)}

				{beanPicks && beanPicks.shelf.length > 0 && (
					<BeanShelf picks={beanPicks} />
				)}

				{/* The header has it on larger screens */}
				{beanPicks?.hasBrews && (
					<Link
						to="/stats"
						className="key-line group flex min-h-14 items-center justify-between gap-4 border border-line-strong bg-paper px-4 py-3 sm:hidden"
					>
						<span className="font-display text-2xl">Stats</span>
						<span className="shrink-0 text-sm text-ink-soft group-hover:text-foreground">
							What your cups say
						</span>
					</Link>
				)}

				{recapCups > 0 && (
					<Link
						to={`/recap/${recapYear}`}
						className="key-line group flex min-h-14 items-center justify-between gap-4 border border-line-strong bg-paper px-4 py-3"
					>
						<span className="font-display text-2xl">
							Your {recapYear} in coffee
						</span>
						<span className="shrink-0 text-sm text-ink-soft group-hover:text-foreground">
							{recapCups} {recapCups === 1 ? "cup" : "cups"}
						</span>
					</Link>
				)}

				{isEmpty && (
					<Notice
						className="rise"
						title="No beans yet"
						body="Add your first bean — the story starts there."
						to="/log/bean"
						action="Add a bean"
					/>
				)}
			</JournalPage>
		</>
	);
}
