import type { ReactNode } from "react";
import CrestMark from "@/components/crest/CrestMark";
import { useCrest } from "@/contexts/crest-context";
import { shortPlace } from "@/lib/origins";
import { cn } from "@/lib/utils";
import { verdictOption } from "@/lib/verdict";
import type { Beans } from "@/types/BeanTypes";

/**
 * A bean as its label: its name in the plain face, which reads faster than the
 * display one, and its crest beside it, to be found by colour and shape.
 */
export default function BeanSelectorCard({
	bean,
	selected,
	onClick,
	record,
	children,
}: {
	bean: Beans;
	selected: boolean;
	onClick: () => void;
	/** What its brews say. */
	record?: string;
	/** What to do with it, along the foot of the card. */
	children?: ReactNode;
}) {
	const crest = useCrest(bean.id);
	const verdict = verdictOption(bean.status);

	return (
		<div
			data-active={selected}
			className={cn(
				"traced hover-line flex min-w-0 scroll-mt-[calc(5rem+env(safe-area-inset-top))] flex-col border",
				selected ? "border-dye bg-dye-tint" : "border-line bg-paper-raised",
			)}
		>
			<button
				type="button"
				onClick={onClick}
				aria-pressed={selected}
				className="flex flex-1 cursor-pointer flex-col text-start"
			>
				<span className="flex w-full flex-1 flex-col px-3 pb-3.5 pt-3 sm:px-4">
					<span className="flex items-start gap-1.5">
						<span className="min-w-0 flex-1">
							<span className="line-clamp-3 text-[17px] font-bold leading-snug text-foreground original:font-display original:text-xl original:font-semibold">
								{bean.name}
							</span>
							<span className="mt-0.5 line-clamp-3 text-sm text-ink-soft sm:line-clamp-2">
								{bean.flavors?.join(", ") || shortPlace(bean)}
							</span>
						</span>
						<CrestMark
							crest={crest}
							loved={bean.status === "Excellent"}
							className="-mr-1.5 h-14 sm:h-16"
						/>
					</span>
					{(verdict || record) && (
						<span className="mt-auto pt-2.5 text-sm text-ink-soft">
							{verdict && (
								<span className={cn("block font-semibold", verdict.text)}>
									{verdict.label}
								</span>
							)}
							{record}
						</span>
					)}
				</span>
			</button>
			{children}
		</div>
	);
}
