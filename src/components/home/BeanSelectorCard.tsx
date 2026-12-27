import { getColorSwatch } from "@/lib/utils";
import { verdictOption } from "@/lib/verdict";
import type { BeanCardProps } from "@/types/BeanTypes";
import { type BeanGlance, starsLabel } from "@/lib/beanPicks";
import RoastDots from "./RoastDots";

/**
 * Compact bag-label card: origin eyebrow, display name, then what you know of
 * it. Once brewed, its rating and grind take the roast spectrum's place.
 */
export default function BeanSelectorCard({
	bean,
	selected,
	onClick,
	glance,
}: {
	bean: BeanCardProps;
	selected: boolean;
	onClick: () => void;
	/** What the current method's brews say about this bean. */
	glance?: BeanGlance;
}) {
	const swatch = getColorSwatch(bean.dominantNote);
	const verdict = verdictOption(bean.status);

	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={selected}
			className={`hover-line group relative flex cursor-pointer flex-col rounded-xl border p-3.5 text-start shadow-card ${
				selected
					? "border-crema bg-crema-tint ring-1 ring-crema/40"
					: "grain-glass border-line hover:border-line-strong"
			}`}
		>
			<div className="flex w-full items-start justify-between gap-2">
				<div className="min-w-0">
					<p className="eyebrow">{bean.origin?.[0] ?? "Blend"}</p>
					<p className="mt-1 line-clamp-2 font-display text-[17px] font-semibold leading-snug tracking-tight text-foreground">
						{bean.name}
					</p>
				</div>
				<div className="mt-1 flex shrink-0 flex-col items-center gap-1.5">
					<span
						className={`size-2 ${swatch.stripe}`}
						title={bean.dominantNote ?? undefined}
						aria-label={bean.dominantNote ?? undefined}
					/>
					{verdict && (
						<span
							className={`size-2 rounded-full ${verdict.dot}`}
							title={verdict.label}
							aria-label={verdict.label}
						/>
					)}
				</div>
			</div>
			<p className="mb-2 mt-1.5 w-full truncate font-data text-[10px] uppercase tracking-[0.12em] text-ink-faint">
				{verdict ? verdict.label : (bean.variety?.join(", ") ?? "")}
			</p>
			{glance?.grind != null ? (
				<p className="mt-auto flex w-full flex-wrap items-baseline justify-between gap-x-2 border-t border-line/70 pt-1.5 font-data text-sm font-semibold tabular-nums">
					{glance.avgRating != null ? (
						<span className="text-crema-deep dark:text-crema">
							{starsLabel(glance.avgRating)}
						</span>
					) : (
						<span className="text-xs font-normal text-ink-faint">unrated</span>
					)}
					<span className="text-foreground">
						<span className="text-xs font-normal text-ink-soft">grind </span>
						{glance.grind}
					</span>
				</p>
			) : (
				<div className="mt-auto pt-3 text-ink-faint">
					<RoastDots level={bean.roastLevel} />
				</div>
			)}
		</button>
	);
}
