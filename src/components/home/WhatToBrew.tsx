import { Link } from "react-router";
import type { BeanPick } from "@/lib/beanPicks";
import { cn } from "@/lib/utils";
import type { BrewMethod } from "@/types/BrewTypes";

/**
 * Beans worth brewing now. Each is one tap from the brew, with the number to
 * set the grinder to written large enough to read from the counter.
 */
export default function WhatToBrew({
	picks,
	method,
}: {
	picks: BeanPick[];
	method: BrewMethod;
}) {
	return (
		<section className={cn("method-" + method, "space-y-4")}>
			<h2 className="font-display text-3xl text-foreground" data-grain-quiet>
				What to brew
			</h2>
			<ul className="grid divide-y divide-line border-y border-line bg-paper sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-y-0">
				{picks.map(({ bean, glance, reason }) => (
					<li key={bean.id} className="min-w-0">
						<Link
							to={`/log/brew?bean=${bean.id}&method=${method}`}
							className="group flex h-full min-h-18 items-center justify-between gap-4 px-1 py-3 transition-colors hover:bg-paper-raised active:bg-paper-sunken sm:flex-col sm:items-start sm:px-6 sm:py-5"
						>
							<span className="min-w-0">
								<span className="line-clamp-2 font-display text-xl font-semibold leading-snug text-foreground sm:text-2xl">
									{bean.name}
								</span>
								<span className="mt-0.5 block text-sm text-ink-soft">
									{reason}
								</span>
							</span>
							{glance.grind != null ? (
								<span className="flex shrink-0 items-baseline gap-2.5">
									<span className="eyebrow">Grind</span>
									<span className="method-ink min-w-8 text-right font-data text-4xl font-light leading-none tabular-nums sm:text-5xl">
										{glance.grind}
									</span>
								</span>
							) : (
								<span className="eyebrow shrink-0 sm:py-3">No grind yet</span>
							)}
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
