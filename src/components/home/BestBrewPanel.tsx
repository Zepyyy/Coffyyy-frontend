import { CheckCircle } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { methodConfig } from "@/lib/brewMethods";
import type { Beans } from "@/types/BeanTypes";
import type { BeanBrewInsights, BrewMethod } from "@/types/BrewTypes";
import BeanHeader from "./BeanHeader";
import BrewSettingsTable from "./BrewSettingsTable";
import MethodSwitch from "./MethodSwitch";
import RatingByGrind from "./RatingByGrind";
import ShotAdviceNote from "./ShotAdviceNote";
import { rowFromBrew, rowFromSummary, type SettingsRow } from "./settingsRows";
import TasteStrengthChart from "./TasteStrengthChart";

/**
 * One bean's notebook page for one method: what you brewed last and what to
 * aim for as one aligned table, then the taste compass and rating by grind.
 * Shared by Home (with the bean header) and the bean page (detailed rows).
 */
export default function BestBrewPanel({
	insights,
	brewCount,
	bean,
	withHeader,
	withBarChart,
	withGraph,
	withLastBrew,
	detailed,
	onMethodChange,
}: {
	insights: BeanBrewInsights;
	brewCount: number;
	bean: Beans;
	withHeader?: boolean;
	withBarChart?: boolean;
	withGraph?: boolean;
	/** Show the last brew and the derived target for this method. */
	withLastBrew?: boolean;
	/** Last, average and best with ratings (the bean page). */
	detailed?: boolean;
	/** Shows the method switch (only when the bean has brews in >1 method). */
	onMethodChange?: (method: BrewMethod) => void;
}) {
	const config = methodConfig(insights.method);
	const lastBrew = insights._lastBrew;
	const espresso = insights.method === "espresso";
	const brewLink = `/log/brew?bean=${bean.id}&method=${insights.method}`;
	const showSwitch = onMethodChange && insights.methods.length > 1;
	const rows: SettingsRow[] = [];
	if ((withLastBrew || detailed) && lastBrew)
		rows.push(rowFromBrew("Last", lastBrew));
	if (detailed) {
		rows.push(rowFromSummary("Average", insights.average));
		if (insights.best) rows.push(rowFromSummary("Best", insights.best, true));
	} else if (withLastBrew) {
		rows.push(
			rowFromSummary(
				// Espresso's advice already says what to aim for.
				insights.best ? (espresso ? "Best" : "Aim for") : "Average",
				insights.target,
				true,
			),
		);
	}

	return (
		<div className="border border-line bg-paper-raised">
			{withHeader && (
				<BeanHeader bean={bean} brewCount={brewCount} insights={insights} />
			)}

			{showSwitch && (
				<div className="flex items-center justify-between gap-4 border-b border-line/70 px-5 pt-2">
					<MethodSwitch
						methods={insights.methods}
						value={insights.method}
						onChange={onMethodChange}
					/>
					<span className="eyebrow hidden sm:inline">
						{insights._dialIn.totalBrews} {config.label.toLowerCase()}
					</span>
				</div>
			)}

			{espresso && (
				<div className="flex flex-col gap-4 border-b border-line/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
					<ShotAdviceNote beanId={bean.id} />
					{!detailed && (
						<Button asChild variant="ink" className="h-12 shrink-0">
							<Link to={brewLink}>Pull a shot</Link>
						</Button>
					)}
				</div>
			)}

			{rows.length > 0 && (
				<div className="border-b border-line/70 px-5 py-4">
					<BrewSettingsTable
						method={insights.method}
						rows={rows}
						withRating={detailed}
					/>
					{(insights._dialIn.isDialedIn || !espresso) && (
						<div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
							{insights._dialIn.isDialedIn ? (
								<span className="method-ink inline-flex items-center gap-1.5 font-data text-[10px] uppercase tracking-[0.14em]">
									<CheckCircle className="size-3" aria-hidden />
									Dialed in
								</span>
							) : (
								<span />
							)}
							{!espresso && (
								<Link
									to={brewLink}
									className="inline-flex min-h-11 items-center font-data text-[11px] uppercase tracking-[0.14em] text-ink-faint transition-colors hover:text-foreground"
								>
									<span className="word-link">Brew this →</span>
								</Link>
							)}
						</div>
					)}
				</div>
			)}

			{(withGraph || withBarChart) && (
				<div className="grid min-w-0 grid-cols-[minmax(0,1fr)] divide-y divide-line/70 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:divide-x sm:divide-y-0">
					{withGraph && (
						<figure className="min-w-0 p-5">
							<figcaption className="eyebrow mb-3">Taste</figcaption>
							<TasteStrengthChart ChartData={insights.recentBrewScores} />
						</figure>
					)}
					{withBarChart && (
						<figure className="min-w-0 p-5">
							<figcaption className="eyebrow mb-3">Rating by grind</figcaption>
							<RatingByGrind points={insights.recentBrewScores} />
						</figure>
					)}
				</div>
			)}
		</div>
	);
}
