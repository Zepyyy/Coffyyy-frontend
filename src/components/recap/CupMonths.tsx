import { Link } from "react-router";
import { cn, formatMoment } from "@/lib/utils";
import type { RecapMonth } from "@/lib/recap";
import type { Beans } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";

/** One hue, stronger with every star. */
const FILL = [20, 38, 56, 78, 100];

function fill(rating: number | null | undefined) {
	if (rating == null) return undefined;
	const step = FILL[Math.min(5, Math.max(1, Math.round(rating))) - 1];
	return `color-mix(in oklab, var(--dye-deep) ${step}%, var(--paper))`;
}

const cell = "block size-6 border border-line-strong sm:size-7";

function monthName(month: number, style: "long" | "short" = "long") {
	return new Date(2024, month, 1).toLocaleDateString(undefined, {
		month: style,
	});
}

function Cup({ brew, bean }: { brew: Brews; bean: Beans | undefined }) {
	const label = [
		bean?.name ?? "Deleted bean",
		formatMoment(brew.date),
		brew.overallRating == null ? "not rated" : `${brew.overallRating}★`,
	].join(" · ");
	const style = { background: fill(brew.overallRating) };
	return bean ? (
		<Link
			to={`/beans/${bean.id}?method=${brew.method}`}
			className={cn(cell, "transition-colors hover:border-ink")}
			style={style}
			title={label}
			aria-label={label}
		/>
	) : (
		<span
			className={cell}
			style={style}
			title={label}
			role="img"
			aria-label={label}
		/>
	);
}

/** Every cup as a square, month by month, coloured by its rating. */
export default function CupMonths({
	months,
	beans,
}: {
	months: RecapMonth[];
	beans: Map<number, Beans>;
}) {
	const few = months.length <= 3;
	return (
		<div className="space-y-6">
			<ol
				className={cn(
					"grid gap-x-4 gap-y-8 sm:gap-x-8",
					few
						? "grid-cols-[repeat(auto-fit,minmax(5rem,1fr))]"
						: "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6",
				)}
			>
				{months.map(({ month, brews, average }) => (
					<li key={month} className="flex min-w-0 flex-col justify-end">
						<ul className="flex flex-wrap-reverse content-start gap-0.5">
							{brews.map((brew) => (
								<li key={brew.id}>
									<Cup
										brew={brew}
										bean={
											brew.beanId == null ? undefined : beans.get(brew.beanId)
										}
									/>
								</li>
							))}
						</ul>
						<p className="mt-2 border-t border-line-strong pt-2 text-[15px] font-medium text-foreground">
							{monthName(month, few ? "long" : "short")}
						</p>
						<p className="flex flex-wrap gap-x-2 font-data text-sm text-ink-soft">
							<span className="whitespace-nowrap">
								{brews.length} {brews.length === 1 ? "cup" : "cups"}
							</span>
							{average != null && <span>{average.toFixed(1)}★</span>}
						</p>
					</li>
				))}
			</ol>
			<p className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-soft">
				<span className="flex items-center gap-2">
					1★
					<span className="flex gap-0.5" aria-hidden>
						{FILL.map((step, index) => (
							<span
								key={step}
								className="size-3.5 border border-line-strong"
								style={{ background: fill(index + 1) }}
							/>
						))}
					</span>
					5★
				</span>
				{months.some(({ brews }) =>
					brews.some(({ overallRating }) => overallRating == null),
				) && (
					<span className="flex items-center gap-2">
						<span className="size-3.5 border border-line-strong" aria-hidden />
						not rated
					</span>
				)}
			</p>
		</div>
	);
}
