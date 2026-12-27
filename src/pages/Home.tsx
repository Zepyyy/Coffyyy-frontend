import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import Panorama from "@/components/grain/Panorama";
import MethodEngraving from "@/components/method/MethodEngraving";
import { useRecipes } from "@/hooks/api/useRecipes";
import {
	isPanorama,
	LIVING_COFFEE_BACKGROUND,
} from "@/components/grain/creatures";
import LivingCoffeeBranch from "@/components/grain/LivingCoffeeBranch";
import { useActiveBackground } from "@/components/grain/useActiveBackground";
import { printFor } from "@/components/grain/useGrainPrefs";
import JournalPage from "@/components/layout/JournalPage";
import { readBrewSelection } from "@/components/log/brewSelection";
import BeanSelectorCard from "@/components/home/BeanSelectorCard";
import BestBrewPanel from "@/components/home/BestBrewPanel";
import SteamCup from "@/components/ui/SteamCup";
import NoBrewsPanel from "@/components/home/NoBrewsPanel";
import PendingTasting from "@/components/home/PendingTasting";
import WhatToBrew from "@/components/home/WhatToBrew";
import AddCard from "@/components/library/AddCard";
import { Button } from "@/components/ui/button";
import { useBeanPicks, useShelfInsights } from "@/hooks/api/useBeanPicks";
import { useAllBeans } from "@/hooks/api/useBeans";
import { useLatestUnratedBrew, useRecentBrews } from "@/hooks/api/useBrews";
import { useBrewCountForBeanId } from "@/hooks/api/useStats";
import type { BeanPicks } from "@/lib/beanPicks";
import { readShotSession } from "@/components/log/shotSession";
import { isBrewMethod } from "@/lib/brewMethods";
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

/**
 * Brings the opened bean's panel into view after a tap, only when little of it
 * shows. `shownId` is the bean the panel has data for.
 */
function useRevealPanel(shownId: number | undefined) {
	const panel = useRef<HTMLDivElement>(null);
	const wanted = useRef<number | null>(null);
	useEffect(() => {
		if (wanted.current == null || wanted.current !== shownId) return;
		if (!panel.current) return;
		wanted.current = null;
		const { top } = panel.current.getBoundingClientRect();
		if (top < window.innerHeight * 0.45) return;
		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		panel.current.scrollIntoView({
			block: "start",
			behavior: reduced ? "instant" : "smooth",
		});
	});
	return {
		panel,
		reveal: (id: number | null) => {
			wanted.current = id;
		},
	};
}

function BeanSection({
	shelf,
	glances,
	method,
}: Pick<BeanPicks, "shelf" | "glances" | "method">) {
	const [searchParams, setSearchParams] = useSearchParams();
	const selectedBeanId = searchParams.get("bean")
		? Number(searchParams.get("bean"))
		: undefined;

	// Unset = the method you brew with, or the bean's latest if it has none.
	const methodParam = searchParams.get("method");
	const selectedMethod = isBrewMethod(methodParam) ? methodParam : method;

	const answer = useShelfInsights(selectedBeanId, selectedMethod);
	const settled = answer != null && answer.beanId === selectedBeanId;
	const beanInsights = answer?.insights;
	const brewCount = useBrewCountForBeanId(selectedBeanId);
	const selectedBean = shelf.find((b) => b.id === selectedBeanId);
	const { panel, reveal } = useRevealPanel(
		settled ? selectedBean?.id : undefined,
	);

	function selectBean(id: number) {
		reveal(id === selectedBeanId ? null : id);
		setSearchParams(
			(prev) => {
				prev.delete("method");
				if (id === selectedBeanId) {
					prev.delete("bean");
				} else {
					prev.set("bean", String(id));
				}
				return prev;
			},
			{ replace: true },
		);
	}

	function selectMethod(method: BrewMethod) {
		setSearchParams(
			(prev) => {
				prev.set("method", method);
				return prev;
			},
			{ replace: true },
		);
	}

	return (
		<section
			className="rise space-y-4 w-full"
			style={{ "--rise-delay": "160ms" } as React.CSSProperties}
		>
			<div
				className="flex items-baseline justify-between"
				data-grain-anchor="shelf-heading"
				data-grain-quiet
			>
				<h2 className="font-display text-2xl italic tracking-tight text-foreground/90">
					Beans
				</h2>
				<Link
					to="/library"
					className="tap tap-key group -my-2 gap-2 font-data text-[12px] uppercase tracking-[0.12em] text-ink-soft transition-colors hover:text-foreground sm:text-[10px] sm:tracking-[0.16em] sm:text-ink-faint max-sm:justify-center sm:inline-flex sm:items-center sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0 word-link"
				>
					<span className="word-link">Manage →</span>
				</Link>
			</div>

			<div
				data-grain-anchor="shelf"
				className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4"
			>
				{shelf.map((bean) => (
					<BeanSelectorCard
						key={bean.id}
						bean={bean}
						selected={bean.id === selectedBeanId}
						glance={glances.get(bean.id)}
						onClick={() => selectBean(bean.id)}
					/>
				))}
				<AddCard label="Add Bean" to="/log/bean" className="min-h-32" />
			</div>

			{selectedBean && (
				<div
					ref={panel}
					className="scroll-mt-[calc(5rem+env(safe-area-inset-top))]"
				>
					{beanInsights && (
						<BestBrewPanel
							insights={beanInsights}
							brewCount={brewCount}
							bean={selectedBean}
							withBarChart
							withHeader
							withGraph
							withLastBrew
							onMethodChange={selectMethod}
						/>
					)}
					{settled && !beanInsights && (
						<NoBrewsPanel bean={selectedBean} method={method} />
					)}
				</div>
			)}
		</section>
	);
}

export default function Home() {
	const [searchParams] = useSearchParams();
	// The bean open below is the one about to be brewed.
	const beanParam = Number(searchParams.get("bean")) || null;
	const recentBrews = useRecentBrews(20);
	const allBeans = useAllBeans();
	const beanMap = new Map(allBeans.map((b) => [b.id, b]));
	const [dismissedBrewIds, setDismissedBrewIds] = useState<number[]>(() =>
		getDismissedFeedbackBrewIds(),
	);
	const unratedBrew = useLatestUnratedBrew(dismissedBrewIds);

	const isEmpty = recentBrews.length === 0 && allBeans.length === 0;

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
	const beanQuery = beanParam ? `&bean=${beanParam}` : "";
	const recipeBean = beanParam ?? lastUse?.beanId;
	const [remembered] = useState(() => readBrewSelection().method);
	const [openShot] = useState(readShotSession);
	const beanPicks = useBeanPicks(remembered);
	const method = beanPicks?.method ?? remembered ?? "espresso";
	const brewLink = (to: BrewMethod) => `/log/brew?method=${to}${beanQuery}`;
	const otherMethod = method === "pour-over" ? "espresso" : "pour-over";
	const now = new Date();
	const background = useActiveBackground();
	const showCoffeeBranch = background.id === LIVING_COFFEE_BACKGROUND;

	return (
		<>
			{isPanorama(background.id) && (
				<section className="journal-cover">
					<Panorama scene={background.id} animated={background.animated} />
					<div className="journal-page cover-copy">
						<p className="text-sm">
							{now.toLocaleDateString(undefined, {
								weekday: "long",
								month: "long",
								day: "numeric",
							})}
						</p>
						<h1>{greetingForHour(now.getHours())}</h1>
						<p className="text-sm">{dailyLine(recentBrews, allBeans.length)}</p>
						<div className="cover-actions">
							<Link to={brewLink(method)}>
								<MethodEngraving method={method} className="size-6" />
								{COVER_ACTION[method]}
							</Link>
							<Link
								className="censer-key !text-inherit"
								to={brewLink(otherMethod)}
							>
								{COVER_ACTION[otherMethod]} <ArrowRight className="size-4" />
							</Link>
						</div>
					</div>
				</section>
			)}
			<JournalPage className="space-y-8 sm:space-y-10">
				{/* The journal opens by talking to you */}
				{!isPanorama(background.id) && (
					<section
						className="rise flex flex-col gap-5 pt-2 sm:pt-0 xl:flex-row xl:items-end xl:justify-between sm:gap-8"
						data-coffee-branch-hero={showCoffeeBranch || undefined}
					>
						<div className="min-w-0">
							<p className="eyebrow" data-grain-quiet>
								{now.toLocaleDateString(undefined, {
									weekday: "long",
									month: "long",
									day: "numeric",
								})}
							</p>
							<h1
								data-grain-quiet
								className="mt-1 text-balance font-display text-[clamp(2.5rem,11.5vw,3.25rem)] italic leading-[1.02] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
							>
								{greetingForHour(now.getHours())}
							</h1>
							<p
								className="mt-3 font-sans text-sm text-ink-soft"
								data-grain-quiet
							>
								{dailyLine(recentBrews, allBeans.length)}
							</p>
						</div>
						{/* The censer, softened: the page's own paper, the house accent as
				    the one warm light, with the original cup's own steam. */}
						<Link
							to={brewLink(method)}
							className="censer-key key-line grain-glass group relative flex w-full shrink-0 items-center gap-4 overflow-hidden border border-line-strong px-5 py-4 active:translate-y-px xl:w-[22rem] sm:px-7"
						>
							<span aria-hidden className="censer-halo" />
							<SteamCup className="relative z-10 size-12 shrink-0 text-crema" />
							<span className="relative z-10 font-display text-[1.75rem] italic leading-none tracking-tight">
								{COVER_ACTION[method]}
							</span>
							<ArrowRight className="relative z-10 ml-auto size-5 text-ink-faint transition-all duration-300 ease-soft group-hover:translate-x-1 group-hover:text-ink" />
						</Link>
						{showCoffeeBranch && (
							<LivingCoffeeBranch
								print={printFor(background.prefs, background.id)}
								animated={background.animated}
							/>
						)}
					</section>
				)}
				{(!isPanorama(background.id) || lastRecipe) && (
					<div
						className="-mt-3 flex flex-wrap items-center justify-between gap-x-6 border-b border-line pb-2 text-sm"
						data-grain-quiet
					>
						{!isPanorama(background.id) && (
							<Link
								className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4"
								to={brewLink(otherMethod)}
							>
								{COVER_ACTION[otherMethod]} <ArrowRight className="size-4" />
							</Link>
						)}
						{lastRecipe && (
							<Link
								className="inline-flex min-h-11 min-w-0 items-center gap-2 [overflow-wrap:anywhere] hover:underline underline-offset-4"
								to={`/log/brew?recipe=${lastRecipe.id}${recipeBean ? `&bean=${recipeBean}` : ""}`}
							>
								<MethodEngraving
									method={lastRecipe.method}
									className="size-6 shrink-0 text-ink-soft"
								/>{" "}
								Brew {lastRecipe.name} again{" "}
								<ArrowRight className="size-4 shrink-0" />
							</Link>
						)}
					</div>
				)}

				{/* A shot measured but never saved: easy to leave behind */}
				{openShot && (
					<Link
						to="/log/brew"
						className="grain-glass key-line group flex min-h-14 items-center justify-between gap-4 border border-line-strong px-4 py-3"
					>
						<span className="min-w-0">
							<span className="eyebrow block">
								{openShot.result ? "Shot not saved yet" : "Shot running"}
							</span>
							<span className="block truncate font-display text-xl italic tracking-tight">
								{openShot.bean}
							</span>
						</span>
						<span className="flex shrink-0 items-center gap-2 font-sans text-sm text-ink-soft group-hover:text-foreground">
							{openShot.result ? "Finish it" : "Open"}
							<ArrowRight className="size-4" aria-hidden />
						</span>
					</Link>
				)}

				{/* Taste feedback for the latest brew that still needs notes */}
				{pendingRating && (
					<div
						className="rise"
						style={{ "--rise-delay": "120ms" } as React.CSSProperties}
					>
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

				{beanPicks?.hasBrews && beanPicks.picks.length > 0 && (
					<WhatToBrew picks={beanPicks.picks} method={beanPicks.method} />
				)}

				{/* Bean selection + panel */}
				{beanPicks && beanPicks.shelf.length > 0 && (
					<BeanSection
						shelf={beanPicks.shelf}
						glances={beanPicks.glances}
						method={beanPicks.method}
					/>
				)}

				{/* Empty state */}
				{isEmpty && (
					<div
						className="rise rounded-xl border border-dashed border-line-strong bg-paper-raised/60 p-12 text-center space-y-3"
						style={{ "--rise-delay": "160ms" } as React.CSSProperties}
					>
						<p className="font-display text-2xl italic text-foreground/70">
							No beans yet
						</p>
						<p className="font-sans text-sm text-ink-soft">
							Add your first bean — the story starts there.
						</p>
						<Button asChild variant="ink" className="mt-2">
							<Link to="/log/bean">Add a bean</Link>
						</Button>
					</div>
				)}
			</JournalPage>
		</>
	);
}
