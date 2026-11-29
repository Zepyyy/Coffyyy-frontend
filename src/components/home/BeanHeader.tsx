import { Link } from "react-router";
import { getColorSwatch } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod } from "@/types/BrewTypes";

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
	const swatch = getColorSwatch(bean.dominantNote);
	return (
		<Link
			to={to}
			className="group flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4"
		>
			<div className="min-w-0">
				<p className="flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-foreground">
					<span className={`size-2 shrink-0 ${swatch.stripe}`} aria-hidden />
					<span className="group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
						{bean.name}
					</span>
				</p>
				<p className="eyebrow mt-1 pl-4.5">
					{[bean.origin.join(", "), bean.dominantNote, bean.process?.join(", ")]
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
