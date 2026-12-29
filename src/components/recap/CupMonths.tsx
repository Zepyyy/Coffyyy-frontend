import CupSquare from "@/components/ui/CupSquare";
import RatingKey from "@/components/ui/RatingKey";
import { cn } from "@/lib/utils";
import type { RecapMonth } from "@/lib/recap";
import type { Beans } from "@/types/BeanTypes";

function monthName(month: number, style: "long" | "short" = "long") {
	return new Date(2024, month, 1).toLocaleDateString(undefined, {
		month: style,
	});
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
									<CupSquare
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
			<RatingKey
				unrated={
					months.some(({ brews }) =>
						brews.some(({ overallRating }) => overallRating == null),
					)
						? "not rated"
						: undefined
				}
			/>
		</div>
	);
}
