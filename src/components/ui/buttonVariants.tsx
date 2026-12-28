import { cva } from "class-variance-authority";

/**
 * Two kinds of button. Cloth (default, ink) is a plain cut of the theme's
 * material, and the theme draws its own fine line on it on hover. Everything
 * else is quiet and answers with a drawn hairline.
 */
export const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
	{
		variants: {
			variant: {
				default: "cloth-key",
				ink: "cloth-key text-lg",
				destructive:
					"bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:text-paper",
				"subtle-destructive":
					"key-line [--key-line-c:var(--destructive)] border border-destructive/30 bg-tag-red-900/50 text-foreground hover:bg-tag-red-900 focus-visible:ring-destructive/20",
				outline: "border border-line-strong bg-paper hover:border-dye",
				secondary:
					"key-line border border-line bg-paper-sunken text-foreground hover:bg-paper-sunken/70",
				ghost: "key-line hover:text-foreground",
				add: "border border-line-strong bg-paper text-ink-soft hover:text-foreground",
			},
			size: {
				default: "px-5 py-2 has-[>svg]:px-4",
				sm: "px-3 py-1.5 text-xs",
				lg: "px-7 py-4 has-[>svg]:px-5",
				"icon-sm": "size-8",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);
