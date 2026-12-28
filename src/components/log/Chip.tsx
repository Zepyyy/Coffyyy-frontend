import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** One choice in a row of them. */
export default function Chip({
	active,
	className,
	...props
}: ComponentProps<"button"> & { active: boolean }) {
	return (
		<button
			type="button"
			data-active={active}
			aria-pressed={active}
			className={cn(
				"opt-frame min-h-11 border px-3 py-1.5 font-data text-xs transition-colors",
				active
					? "border-primary bg-primary/10 text-primary-800 dark:text-primary-200"
					: "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
				className,
			)}
			{...props}
		/>
	);
}
