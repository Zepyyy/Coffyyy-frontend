import { cn } from "@/lib/utils";

export const chipClass = (active: boolean) =>
	cn(
		"opt-frame min-h-11 border px-3 py-1.5 font-data text-xs transition-colors",
		active
			? "border-primary bg-primary/10 text-primary-800 dark:text-primary-200"
			: "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
	);

export const inputClass =
	"rounded-lg border border-line-strong bg-paper-raised px-3 py-2.5 sm:py-1.5 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-crema/60";
