import { cva } from "class-variance-authority";

export const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
	{
		variants: {
			variant: {
				default:
					"key-frame bg-primary text-primary-foreground hover:bg-primary/90",
				ink: "key-ruler bg-foreground text-background font-display text-base italic hover:bg-foreground/85",
				destructive:
					"key-arm bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
				"subtle-destructive":
					"key-line [--key-line-c:var(--destructive)] bg-tag-red-900/40 text-foreground hover:bg-tag-red-900 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-tag-red-900/40 dark:hover:bg-tag-red-900 border border-tag-red-100/30",
				outline:
					"key-trace-host relative border bg-background shadow-xs hover:bg-primary/15 border-primary/30 hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
				secondary:
					"key-line bg-secondary text-secondary-foreground hover:bg-secondary/80",
				ghost:
					"key-line hover:bg-primary/10 hover:text-foreground dark:hover:bg-primary/50",
				add: "key-ticks border border-dashed border-primary/30 bg-primary/5 text-primary-800/80 dark:text-primary-200/80 hover:bg-primary/10 dark:hover:bg-primary/10",
			},
			size: {
				default: "px-4 py-2 has-[>svg]:px-3 rounded-lg",
				sm: "px-3 py-1.5 text-xs rounded-md",
				lg: "px-6 py-4 has-[>svg]:px-4 rounded-xl",
				"icon-sm": "size-8",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);
