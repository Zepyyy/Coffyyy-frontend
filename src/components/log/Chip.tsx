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
				"traced min-h-11 border px-3 py-1.5 font-data text-xs transition-colors",
				active
					? "border-dye bg-dye/10 text-dye-deep"
					: "border-border bg-background text-muted-foreground hover:border-dye/40 hover:text-foreground",
				className,
			)}
			{...props}
		/>
	);
}
