import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Every journal page opens the same way: the page's name in italic Fraunces.
 * A subtitle only when it says something specific (the brewer being edited).
 */
export default function PageTitle({
	children,
	subtitle,
	className,
}: {
	children: ReactNode;
	subtitle?: ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("min-w-0", className)} data-grain-quiet>
			<h1 className="break-words font-display text-4xl italic tracking-tight text-foreground/90">
				{children}
			</h1>
			{subtitle && (
				<p className="mt-1 font-sans text-sm text-ink-soft">{subtitle}</p>
			)}
		</div>
	);
}
