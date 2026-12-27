import { Link } from "react-router";
import type { BeanPick } from "@/lib/beanPicks";
import { cn } from "@/lib/utils";
import type { BrewMethod } from "@/types/BrewTypes";

/** Beans worth brewing now, each row one tap from the brew with its grind. */
export default function WhatToBrew({
	picks,
	method,
}: {
	picks: BeanPick[];
	method: BrewMethod;
}) {
	return (
		<section className={cn("method-" + method, "space-y-3")}>
			<h2
				className="font-display text-2xl italic tracking-tight text-foreground/90"
				data-grain-quiet
			>
				What to brew
			</h2>
			<ul className="grain-glass divide-y divide-line/70 border border-line">
				{picks.map(({ bean, glance, reason }) => (
					<li key={bean.id}>
						<Link
							to={`/log/brew?bean=${bean.id}&method=${method}`}
							className="group flex min-h-16 items-center justify-between gap-4 px-4 py-2.5 transition-colors hover:bg-paper-sunken/60 active:bg-paper-sunken"
						>
							<span className="min-w-0">
								<span className="line-clamp-2 font-display text-lg font-semibold leading-snug tracking-tight text-foreground">
									{bean.name}
								</span>
								<span className="block font-sans text-sm text-ink-soft">
									{reason}
								</span>
							</span>
							{glance.grind != null ? (
								<span className="flex shrink-0 items-baseline gap-2">
									<span className="eyebrow">Grind</span>
									<span className="method-ink min-w-8 text-right font-data text-3xl font-semibold leading-none tabular-nums">
										{glance.grind}
									</span>
								</span>
							) : (
								<span className="eyebrow shrink-0">New</span>
							)}
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
