import { Link } from "react-router";
import { cn, getColorSwatch } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod } from "@/types/BrewTypes";
import { placeLabel } from "@/lib/origins";

export default function BeanHeader({
	bean,
	brewCount,
	insights,
}: {
	bean: Beans;
	brewCount: number;
	insights: { method: BrewMethod; methods: BrewMethod[] };
}) {
	// Carry the picked method over to the bean page when there is a choice.
	const to =
		insights.methods.length > 1
			? `/beans/${bean.id}?method=${insights.method}`
			: `/beans/${bean.id}`;
	return (
		<Link
			to={to}
			className="group flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4"
		>
			<div className="min-w-0">
				<p className="flex items-center gap-2.5 font-display text-2xl font-semibold text-foreground">
					<span
						className={cn(
							"h-3 w-5 shrink-0",
							getColorSwatch(bean.dominantNote).stripe,
						)}
						aria-hidden
					/>
					<span className="word-link">{bean.name}</span>
				</p>
				<p className="eyebrow mt-1">
					{[placeLabel(bean), bean.dominantNote, bean.process?.join(", ")]
						.filter(Boolean)
						.join(" · ")}
				</p>
			</div>
			<p className="eyebrow shrink-0 pt-1.5">
				{brewCount} brew{brewCount !== 1 ? "s" : ""}
			</p>
		</Link>
	);
}
