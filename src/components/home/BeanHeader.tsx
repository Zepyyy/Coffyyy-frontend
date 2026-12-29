import { Link } from "react-router";
import CrestMark from "@/components/crest/CrestMark";
import { useCrest } from "@/contexts/crest-context";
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
	const crest = useCrest(bean.id);
	// Carry the picked method over to the bean page when there is a choice.
	const to =
		insights.methods.length > 1
			? `/beans/${bean.id}?method=${insights.method}`
			: `/beans/${bean.id}`;
	return (
		<div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
			<div className="min-w-0">
				<Link
					to={to}
					className="group flex items-center gap-2.5 font-display text-2xl font-semibold text-foreground"
				>
					<CrestMark
						crest={crest}
						loved={bean.status === "Excellent"}
						className="-my-1 h-10"
					/>
					<span className="word-link">{bean.name}</span>
				</Link>
				<p className="eyebrow mt-1">
					{[placeLabel(bean), bean.dominantNote, bean.process?.join(", ")]
						.filter(Boolean)
						.join(" · ")}
				</p>
			</div>
			<div className="-my-1.5 flex shrink-0 gap-5 text-[15px] font-medium text-ink-soft">
				<Link
					to={to}
					className="group inline-flex min-h-11 items-center hover:text-foreground"
				>
					<span className="word-link">
						{brewCount} brew{brewCount !== 1 ? "s" : ""}
					</span>
				</Link>
				<Link
					to={`/beans/${bean.id}/edit`}
					className="group inline-flex min-h-11 items-center hover:text-foreground"
				>
					<span className="word-link">Edit</span>
					<span className="sr-only"> {bean.name}</span>
				</Link>
			</div>
		</div>
	);
}
