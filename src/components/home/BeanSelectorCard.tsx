import { cn, getColorSwatch } from "@/lib/utils";
import { verdictOption } from "@/lib/verdict";
import type { BeanCardProps } from "@/types/BeanTypes";
import { type BeanGlance, starsLabel } from "@/lib/beanPicks";
import RoastDots from "./RoastDots";
import { shortPlace } from "@/lib/origins";

/**
 * A bean as a label: its note as a swatch, its name, then what you
 * know of it. Once brewed, its rating and grind take the roast spectrum's place.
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
			data-active={selected}
			className={cn(
				"traced hover-line group flex min-h-40 cursor-pointer flex-col border p-4 text-start",
				selected ? "border-dye bg-dye-tint" : "border-line bg-paper-raised",
			)}
		>
			<span className="flex w-full items-center gap-2">
				<span
					className={cn("h-2.5 w-4 shrink-0", swatch.stripe)}
					title={bean.dominantNote ?? undefined}
					aria-label={bean.dominantNote ?? undefined}
					role="img"
				/>
				<span className="eyebrow truncate">{shortPlace(bean) ?? "Blend"}</span>
			</span>
			<span className="mt-1.5 line-clamp-2 font-display text-xl font-semibold leading-tight text-foreground">
				{bean.name}
			</span>
			<span
				className={cn(
					"mt-1 w-full truncate text-sm",
					verdict ? verdict.text : "text-ink-faint",
				)}
			>
				{verdict ? verdict.label : (bean.variety?.join(", ") ?? "")}
			</span>
			{glance?.grind != null ? (
				<span className="mt-auto flex w-full flex-wrap items-baseline justify-between gap-x-2 pt-3 font-data text-[15px] font-semibold tabular-nums">
					{glance.avgRating != null ? (
						<span className="text-dye-deep">
							{starsLabel(glance.avgRating)}
						</span>
					) : (
						<span className="text-sm font-normal text-ink-faint">unrated</span>
					)}
					<span className="text-foreground">
						<span className="text-sm font-normal text-ink-soft">grind </span>
						{glance.grind}
					</span>
				</span>
			) : (
				<span className="mt-auto pt-3 text-ink-faint">
					<RoastDots level={bean.roastLevel} />
				</span>
			)}
		</button>
	);
}
