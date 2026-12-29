import { ArrowLeft, Pencil } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import BeanVerdictPicker from "@/components/feedback/BeanVerdictPicker";
import {
	BrewLedgerRow,
	LedgerHeader,
} from "@/components/history/BrewLedgerRow";
import { Button } from "@/components/ui/button";
import Notice from "@/components/ui/Notice";
import BestBrewPanel from "@/components/home/BestBrewPanel";
import RoastDots from "@/components/home/RoastDots";
import JournalPage from "@/components/layout/JournalPage";
import BagDates from "@/components/library/BagDates";
import DeleteBean from "@/components/library/DeleteBean";
import { CoffeeBag } from "@/components/library/PackingTable";
import { useAllMachines } from "@/hooks/api/useMachines";
import { useBean } from "@/hooks/api/useBeans";
import { useBrewsForBeanId } from "@/hooks/api/useBrews";
import { useRecipes } from "@/hooks/api/useRecipes";
import {
	useBeanBrewInsights,
	useBrewCountForBeanId,
} from "@/hooks/api/useStats";
import { isBrewMethod, methodConfig } from "@/lib/brewMethods";
import { idParam } from "@/lib/utils";
import type { BrewMethod } from "@/types/BrewTypes";
import { placeLabel } from "@/lib/origins";

export default function Bean() {
	const { BeanId } = useParams();
	const beanId = idParam(BeanId);
	const [searchParams, setSearchParams] = useSearchParams();
	// Unset = the bean's most recent method (resolved by the insights query).
	const methodParam = searchParams.get("method");
	const selectedMethod = isBrewMethod(methodParam) ? methodParam : undefined;

	const allMachines = useAllMachines();
	const allRecipes = useRecipes();
	const bean = useBean(beanId);
	const brewCount = useBrewCountForBeanId(beanId);
	const insights = useBeanBrewInsights(beanId, selectedMethod);
	const allBrews = useBrewsForBeanId(beanId);

	const machineNameById = new Map(allMachines.map((m) => [m.id, m.name]));
	const recipeById = new Map(allRecipes.map((r) => [r.id, r]));
	const multiMethod = (insights?.methods.length ?? 0) > 1;
	const method = insights?.method;
	const methodLabel = method ? methodConfig(method).label.toLowerCase() : "";
	// With more than one method, the ledger follows the switch too.
	const brews =
		multiMethod && method
			? allBrews?.filter((brew) => methodConfig(brew.method).method === method)
			: allBrews;
	const shownCount = brews?.length ?? brewCount;

	function selectMethod(next: BrewMethod) {
		setSearchParams(
			(prev) => {
				prev.set("method", next);
				return prev;
			},
			{ replace: true },
		);
	}

	if (bean === null)
		return (
			<JournalPage>
				<Notice
					title="Bean not found"
					body="It may have been deleted, here or on another device."
					to="/library"
					action="Back to library"
				/>
			</JournalPage>
		);
	if (!bean) {
		return (
			<div className="flex h-64 items-center justify-center">
				<p className="font-sans text-muted-foreground">Loading…</p>
			</div>
		);
	}

	const beanMeta = [
		placeLabel(bean),
		bean.dominantNote,
		bean.process?.join(", "),
	]
		.filter(Boolean)
		.join(" · ");
	const details = [bean.botanic, bean.designation, ...(bean.variety ?? [])]
		.filter(Boolean)
		.join(" · ");

	return (
		<JournalPage className="space-y-8">
			<div className="flex flex-wrap items-center justify-between gap-x-6 text-[15px] font-medium text-ink-soft">
				<Link
					to="/library#beans"
					className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-foreground"
				>
					<ArrowLeft className="size-3.5" aria-hidden />
					All beans
				</Link>
				<div className="flex flex-wrap items-center gap-x-6">
					<Link
						to={`/beans/${beanId}/edit`}
						className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-foreground"
					>
						<Pencil className="size-3.5" aria-hidden />
						Edit bean
					</Link>
					<DeleteBean bean={bean} brewCount={brewCount} />
				</div>
			</div>

			{/* The bean's own bag, standing on the Library's counter line */}
			<header className="grid items-end gap-x-10 gap-y-6 sm:grid-cols-[14rem_minmax(0,1fr)]">
				<div>
					<div className="bean-portrait" aria-hidden>
						<CoffeeBag coffee={bean} />
					</div>
					<Link
						to={`/beans/${beanId}/edit#bag`}
						className="group inline-flex min-h-11 w-44 items-center justify-center text-[15px] font-medium text-ink-soft hover:text-foreground sm:w-56"
					>
						<span className="word-link">Change its look</span>
					</Link>
				</div>
				<div className="min-w-0 space-y-4 pb-6">
					<div>
						{bean.brand && <p className="eyebrow mb-1">{bean.brand}</p>}
						<h1 className="break-words font-display text-5xl leading-[1.05] text-foreground">
							{bean.name}
						</h1>
						{beanMeta && (
							<p className="mt-2 font-sans text-sm text-ink-soft">{beanMeta}</p>
						)}
						{bean.flavors?.length > 0 && (
							<p className="mt-1 font-display text-xl text-foreground">
								{bean.flavors.join(", ")}
							</p>
						)}
						<div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-ink-soft">
							<RoastDots level={bean.roastLevel} />
							{details && <span className="eyebrow">{details}</span>}
						</div>
					</div>
					<div className="border-t border-line/70 pt-4">
						<BagDates bean={bean} />
					</div>
					<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-line/70 pt-4">
						<BeanVerdictPicker beanId={bean.id} status={bean.status} />
						<Button asChild variant="ink" className="shrink-0">
							<Link
								to={`/log/brew?bean=${beanId}${method ? `&method=${method}` : ""}`}
							>
								Log a brew with this bean
							</Link>
						</Button>
					</div>
				</div>
			</header>

			{insights && (
				<BestBrewPanel
					insights={insights}
					brewCount={brewCount}
					bean={bean}
					detailed
					onMethodChange={selectMethod}
				/>
			)}

			<div className="space-y-3">
				<p className="font-data text-xs text-muted-foreground">
					{shownCount} {multiMethod ? `${methodLabel} ` : ""}brew
					{shownCount !== 1 ? "s" : ""}
					{multiMethod ? ` · ${brewCount} in all` : ""}
				</p>

				{brews === undefined && (
					<div className="space-y-2">
						{[1, 2, 3].map((i) => (
							<div
								key={i}
								className="h-17 animate-pulse rounded border border-line bg-paper-sunken"
							/>
						))}
					</div>
				)}

				{brews?.length === 0 && (
					<Notice
						title="No brews yet"
						body="Log your first brew with this bean."
						to={`/log/brew?bean=${beanId}${method ? `&method=${method}` : ""}`}
						action="Log a brew"
					/>
				)}

				{brews && brews.length > 0 && (
					<div>
						<LedgerHeader />
						<div className="rounded-xl border border-line bg-paper-raised shadow-card">
							{brews.map((brew) => (
								<BrewLedgerRow
									key={brew.id}
									brew={brew}
									machineName={
										brew.machineId
											? machineNameById.get(brew.machineId)
											: undefined
									}
									bean={bean}
									recipe={
										brew.recipeId != null
											? recipeById.get(brew.recipeId)
											: undefined
									}
								/>
							))}
						</div>
					</div>
				)}
			</div>
		</JournalPage>
	);
}
