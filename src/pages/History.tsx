import { ArrowLeft, Search } from "lucide-react";
import PageTitle from "@/components/layout/PageTitle";
import { useMemo } from "react";
import { Link } from "react-router";
import JournalPage from "@/components/layout/JournalPage";
import { BeanChapter } from "@/components/history/BeanChapter";
import {
	BrewLedgerRow,
	LedgerHeader,
} from "@/components/history/BrewLedgerRow";
import { Button } from "@/components/ui/button";
import Ornament from "@/components/ornament/Ornament";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { MethodIcon, MethodStamp } from "@/components/method/MethodMarks";
import { methodInkClass } from "@/lib/methodIdentity";
import { isBrewMethod, methodConfig } from "@/lib/brewMethods";
import { useAllBeans } from "@/hooks/api/useBeans";
import { useHistoryBrews } from "@/hooks/api/useBrews";
import { useAllMachines, useMachine } from "@/hooks/api/useMachines";
import { useRecipes } from "@/hooks/api/useRecipes";
import { useBrewMethodsInUse } from "@/hooks/api/useStats";
import { useGrowingList } from "@/hooks/useGrowingList";
import { useUrlParams } from "@/hooks/useUrlParams";
import { useUrlSearch } from "@/hooks/useUrlSearch";
import { cn, formatRelativeDay, idParam } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod, Brews } from "@/types/BrewTypes";

type ViewMode = "bean" | "timeline";
type MethodFilter = "all" | BrewMethod;

/** All / Espresso / Pour-over / Moka, for the methods the journal uses. */
function MethodChips({
	methods,
	value,
	onChange,
}: {
	methods: BrewMethod[];
	value: MethodFilter;
	onChange: (value: MethodFilter) => void;
}) {
	const options: Array<{ value: MethodFilter; label: string }> = [
		{ value: "all", label: "All" },
		...methods.map((method) => ({
			value: method,
			label: methodConfig(method).label,
		})),
	];
	const ink = (value: MethodFilter) =>
		value === "all" ? undefined : methodInkClass(value);
	return (
		<div
			role="group"
			aria-label="Filter by brew method"
			className="flex flex-wrap gap-2"
		>
			{options.map((option) => {
				const active = option.value === value;
				return (
					<button
						key={option.value}
						type="button"
						onClick={() => onChange(option.value)}
						aria-pressed={active}
						className={cn(
							ink(option.value),
							"inline-flex items-center gap-1.5 border px-3 py-[13px] font-data text-[13px] font-medium sm:px-2.5 sm:py-1 transition-colors",
							active
								? "border-[var(--method,var(--dye-deep))] bg-dye-tint text-[var(--method,var(--ink))]"
								: "border-line bg-paper text-ink-faint hover:border-dye hover:text-foreground",
						)}
					>
						{option.value !== "all" && (
							<MethodIcon method={option.value} label={false} />
						)}
						{option.label}
					</button>
				);
			})}
		</div>
	);
}

const RATING_FILTER_OPTIONS: Array<{ value: "all" | number; label: string }> = [
	{ value: "all", label: "All ratings" },
	{ value: 4, label: "4★ and up" },
	{ value: 3, label: "3★ and up" },
	{ value: 2, label: "2★ and up" },
];

function HistorySkeleton() {
	return (
		<div className="space-y-3">
			{[1, 2, 3].map((i) => (
				<div
					key={i}
					className="h-24 animate-pulse border border-border bg-muted/40"
				/>
			))}
		</div>
	);
}

/** A quiet opening balance; the actual attempts are the page's focus. */
function StoryStrip({ brews }: { brews: Brews[] | undefined }) {
	if (brews === undefined) return null;
	const rated = brews.filter((brew) => brew.overallRating != null);
	const average = rated.length
		? rated.reduce((sum, brew) => sum + Number(brew.overallRating), 0) /
			rated.length
		: null;
	const beans = new Set(
		brews.flatMap((brew) => (brew.beanId == null ? [] : [brew.beanId])),
	).size;
	return (
		<p
			className="flex flex-wrap gap-x-5 gap-y-1 font-data text-[15px] text-ink-soft"
			data-grain-quiet
		>
			<span>
				{brews.length} {brews.length === 1 ? "brew" : "brews"}
			</span>
			<span>
				{beans} {beans === 1 ? "bean" : "beans"}
			</span>
			{average != null && <span>{average.toFixed(1)}★ avg</span>}
			{brews.length > 0 &&
				[
					{ to: "/stats", label: "Stats" },
					{ to: "/recap", label: "Year in coffee" },
				].map(({ to, label }) => (
					<Link
						key={to}
						to={to}
						className="group -my-3 inline-flex min-h-11 items-center"
					>
						<span className="underline underline-offset-4 hover:text-foreground">
							{label}
						</span>
					</Link>
				))}
		</p>
	);
}

/** The groups holding the first `rows` entries, and how many each may draw. */
function takeRows<T>(
	groups: T[],
	entries: (group: T) => Brews[],
	rows: number,
) {
	const shown: Array<{ group: T; rows: number }> = [];
	for (const group of groups) {
		if (rows <= 0) break;
		shown.push({ group, rows });
		rows -= entries(group).length;
	}
	return shown;
}

export default function History() {
	const [params, updateParams] = useUrlParams();
	const search = params.get("q") ?? "";
	const ratingParam = Number(params.get("rating"));
	const ratingFilter = [2, 3, 4].includes(ratingParam) ? ratingParam : "all";
	const brewerScoped = params.has("brewer");
	const brewerId = idParam(params.get("brewer"));
	const loadedBrewer = useMachine(brewerId);
	const brewer = loadedBrewer?.id === brewerId ? loadedBrewer : undefined;
	const brewerUnavailable =
		brewerScoped && (brewerId == null || loadedBrewer === null);
	const view: ViewMode =
		brewerScoped || params.get("view") === "timeline" ? "timeline" : "bean";
	const methodParam = params.get("method");
	const methodFilter: MethodFilter = isBrewMethod(methodParam)
		? methodParam
		: "all";
	const recipeId = Number(params.get("recipe"));
	const hasRecipeFilter = Number.isSafeInteger(recipeId) && recipeId > 0;
	function updateParam(key: string, value: string, defaultValue = "") {
		updateParams((next) => {
			if (value === defaultValue) next.delete(key);
			else next.set(key, value);
		});
	}
	const searchField = useUrlSearch(search, (value) => updateParam("q", value));
	const setView = (value: ViewMode) => updateParam("view", value, "bean");
	const setMethodFilter = (value: MethodFilter) =>
		updateParam("method", value, "all");
	const setRatingFilter = (value: string | number) =>
		updateParam("rating", String(value), "all");

	const minRating = ratingFilter === "all" ? null : ratingFilter;
	const searchedBrews = useHistoryBrews(search, minRating);
	const beans = useAllBeans();
	const machines = useAllMachines();
	const allRecipes = useRecipes();
	const methodsInUse = useBrewMethodsInUse();
	const multiMethod = !brewerScoped && methodsInUse.length > 1;
	// A filter for a method that no longer has brews falls back to All.
	const activeMethod: MethodFilter =
		methodFilter !== "all" && multiMethod && methodsInUse.includes(methodFilter)
			? methodFilter
			: "all";

	const brews = useMemo(
		() =>
			searchedBrews?.filter(
				(brew) =>
					(!brewerScoped ||
						(brewerId != null && brew.machineId === brewerId)) &&
					(activeMethod === "all" || brew.method === activeMethod) &&
					(!hasRecipeFilter || brew.recipeId === recipeId),
			),
		[
			searchedBrews,
			brewerScoped,
			brewerId,
			activeMethod,
			hasRecipeFilter,
			recipeId,
		],
	);

	const recipeMap = useMemo(
		() => new Map(allRecipes.map((recipe) => [recipe.id, recipe])),
		[allRecipes],
	);

	const beanMap = useMemo(
		() =>
			new Map<number | undefined, Beans>(beans.map((bean) => [bean.id, bean])),
		[beans],
	);
	const machineNameMap = useMemo(
		() => new Map(machines.map((machine) => [machine.id, machine.name])),
		[machines],
	);

	const hasActiveFilters =
		search.trim().length > 0 ||
		ratingFilter !== "all" ||
		activeMethod !== "all" ||
		hasRecipeFilter;

	/** beanId → brews, chapters ordered by most recent activity. */
	const chapters = useMemo(() => {
		if (!brews || view !== "bean") return [];
		const groups = new Map<number | undefined, Brews[]>();
		for (const brew of brews) {
			const list = groups.get(brew.beanId) ?? [];
			list.push(brew);
			groups.set(brew.beanId, list);
		}
		return [...groups.entries()].sort(
			(a, b) => +new Date(b[1][0].date) - +new Date(a[1][0].date),
		);
	}, [brews, view]);

	/** date-day → brews, for the flat timeline view. */
	const timeline = useMemo(() => {
		if (!brews || view !== "timeline") return [];
		const groups = new Map<string, { label: string; entries: Brews[] }>();
		for (const brew of brews) {
			const date = new Date(brew.date);
			const day = date.toDateString();
			const group = groups.get(day);
			if (group) {
				group.entries.push(brew);
				continue;
			}
			groups.set(day, { label: formatRelativeDay(date), entries: [brew] });
		}
		return [...groups.entries()];
	}, [brews, view]);

	const { rows, hasMore, watchEnd, showAll } = useGrowingList(
		params.toString(),
		brews?.length ?? 0,
	);
	const shownChapters = takeRows(chapters, ([, brews]) => brews, rows);
	const shownDays = takeRows(timeline, ([, day]) => day.entries, rows);

	function clearFilters() {
		searchField.clear();
		updateParams((next) => {
			for (const key of ["q", "rating", "method", "recipe"]) next.delete(key);
		});
	}

	return (
		<JournalPage>
			<div className="space-y-6">
				{brewerScoped ? (
					<header className="space-y-2" data-grain-quiet>
						<Link
							to="/library#brewers"
							className="word-link inline-flex min-h-11 items-center gap-2 font-sans text-sm"
						>
							<ArrowLeft className="size-4" aria-hidden /> Brewers
						</Link>
						<div className="flex items-center gap-4">
							{brewer && <MethodStamp method={brewer.method} size="md" />}
							<div className="min-w-0">
								<h1 className="break-words font-display text-[2.75rem] leading-[1.1] text-foreground">
									{brewer ? brewer.name || "Unnamed brewer" : "Brewer history"}
								</h1>
								{brewer && (
									<p className="mt-1 font-sans text-sm text-muted-foreground">
										Brew history
									</p>
								)}
							</div>
						</div>
					</header>
				) : (
					<PageTitle>History</PageTitle>
				)}

				{!brewerScoped && <StoryStrip brews={brews} />}

				{hasRecipeFilter && (
					<p className="flex flex-wrap items-baseline gap-3 border-b border-line pb-3 font-sans text-sm text-ink-soft">
						<span>
							Brews following{" "}
							<strong className="text-foreground">
								{recipeMap.get(recipeId)?.name ?? "this recipe"}
							</strong>
						</span>
						<Link to="/recipes" className="word-link font-data text-xs">
							All recipes
						</Link>
					</p>
				)}

				<div className="flex flex-col gap-3 border-y border-line py-4 sm:flex-row sm:items-center">
					{!brewerScoped && (
						<SegmentedControl
							ariaLabel="History view"
							className="w-fit"
							options={[
								{ value: "bean", label: "By bean" },
								{ value: "timeline", label: "Timeline" },
							]}
							value={view}
							onChange={setView}
						/>
					)}
					<label className="relative block min-w-0 flex-1">
						<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
						<input
							className="h-11 w-full min-w-0 rounded-lg border border-line-strong bg-paper pl-9 pr-3 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-dye/60"
							placeholder="Search brews…"
							value={searchField.text}
							onChange={(e) => searchField.type(e.target.value)}
							aria-label="Search brews by bean, brewer, recipe or notes"
						/>
					</label>
					<label className="relative block">
						<select
							className="h-11 w-full appearance-none rounded-lg border border-line-strong bg-paper px-3 font-sans text-sm text-ink-soft focus:outline-none focus:ring-1 focus:ring-dye/60"
							value={ratingFilter === "all" ? "all" : String(ratingFilter)}
							onChange={(e) => {
								const v = e.target.value;
								setRatingFilter(v === "all" ? "all" : Number(v));
							}}
							aria-label="Minimum rating filter"
						>
							{RATING_FILTER_OPTIONS.map((o) => (
								<option
									key={o.label}
									value={o.value === "all" ? "all" : String(o.value)}
								>
									{o.label}
								</option>
							))}
						</select>
					</label>
					{hasActiveFilters && (
						<button
							type="button"
							onClick={clearFilters}
							className="w-fit px-2 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
						>
							Clear
						</button>
					)}
				</div>

				{multiMethod && (
					<MethodChips
						methods={methodsInUse}
						value={activeMethod}
						onChange={setMethodFilter}
					/>
				)}

				{brews === undefined && <HistorySkeleton />}

				{brews !== undefined && brews.length === 0 && (
					<div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
						<div className="relative h-28 w-60 max-w-full">
							<Ornament piece="sprig" />
						</div>
						<p className="font-display text-3xl text-foreground">
							{hasActiveFilters
								? "Nothing matches"
								: brewerUnavailable
									? "Brewer unavailable"
									: "No brews yet"}
						</p>
						<p className="font-sans text-sm text-muted-foreground">
							{hasActiveFilters
								? "Try clearing the search or filters."
								: brewerUnavailable
									? "This brewer is no longer in your library."
									: brewerScoped
										? "Brews logged with this brewer will appear here."
										: "Log your first brew and the story starts here."}
						</p>
						{hasActiveFilters ? (
							<Button
								type="button"
								variant="secondary"
								className="mt-2"
								onClick={clearFilters}
							>
								Clear filters
							</Button>
						) : brewerScoped && !brewer ? null : (
							<Button asChild variant="ink" className="mt-2">
								<Link
									to={
										brewer
											? `/log/brew?brewer=${brewer.id}&method=${brewer.method}`
											: "/log/brew"
									}
								>
									Log a brew
								</Link>
							</Button>
						)}
					</div>
				)}

				{brews !== undefined && brews.length > 0 && (
					<div>
						<LedgerHeader
							showMethod={multiMethod}
							showBean={view === "timeline"}
							brewerScoped={brewerScoped}
						/>
						<div className="space-y-4">
							{view === "bean" &&
								shownChapters.map(({ group: [beanId, beanBrews], rows }) => (
									<BeanChapter
										key={beanId ?? "unknown"}
										bean={beanMap.get(beanId)}
										brews={beanBrews}
										machineNames={machineNameMap}
										recipes={recipeMap}
										showMethod={multiMethod}
										rows={rows}
									/>
								))}

							{view === "timeline" &&
								shownDays.map(({ group: [day, { label, entries }], rows }) => (
									<section
										key={day}
										className="rounded-xl border border-line bg-paper-raised shadow-card"
									>
										<header className="border-b border-line/60 px-3 py-2.5 sm:px-4">
											<h2 className="font-display text-2xl text-foreground">
												{label}
											</h2>
										</header>
										<div>
											{entries.slice(0, rows).map((brew) => (
												<BrewLedgerRow
													key={brew.id}
													brew={brew}
													machineName={
														brew.machineId != null
															? machineNameMap.get(brew.machineId)
															: undefined
													}
													bean={
														brew.beanId != null
															? (beanMap.get(brew.beanId) ?? null)
															: null
													}
													recipe={
														brew.recipeId != null
															? recipeMap.get(brew.recipeId)
															: undefined
													}
													showMethod={multiMethod}
													showBean
													brewerScoped={brewerScoped}
												/>
											))}
										</div>
									</section>
								))}
						</div>
						{hasMore && (
							<div ref={watchEnd} className="pt-4 text-center">
								<Button type="button" variant="secondary" onClick={showAll}>
									Show all {brews.length} brews
								</Button>
							</div>
						)}
					</div>
				)}
			</div>
		</JournalPage>
	);
}
