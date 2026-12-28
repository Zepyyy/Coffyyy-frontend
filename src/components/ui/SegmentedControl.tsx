import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string> = {
	value: T;
	label: string;
	/** Drawn before the label (e.g. a method icon). */
	icon?: ReactNode;
	/** Extra classes on the option; a `method-*` class inks it. */
	className?: string;
};

/**
 * View switch: plain words, and a hairline drawn under the active one.
 * No track, no nested boxes. The line is the whole control.
 */
export default function SegmentedControl<T extends string>({
	options,
	value,
	onChange,
	ariaLabel,
	className,
	disabled,
}: {
	options: Array<SegmentedOption<T>>;
	value: T;
	onChange: (value: T) => void;
	ariaLabel: string;
	className?: string;
	/** Shows the value but locks every option. */
	disabled?: boolean;
}) {
	return (
		<div
			role="group"
			aria-label={ariaLabel}
			className={cn("flex flex-wrap items-center gap-x-5 gap-y-1", className)}
		>
			{options.map((option) => {
				const active = option.value === value;
				return (
					<button
						key={option.value}
						type="button"
						onClick={() => onChange(option.value)}
						aria-pressed={active}
						data-active={active}
						disabled={disabled}
						className={cn(
							"opt-key inline-flex min-h-11 items-center gap-1.5 py-2 text-[15px] font-medium transition-colors [--key-line-c:var(--method,var(--dye-deep))] active:translate-y-px disabled:cursor-not-allowed",
							option.className,
							active
								? "text-[var(--method,var(--ink))]"
								: "text-ink-faint hover:text-foreground disabled:hover:text-ink-faint",
							disabled && !active && "opacity-50",
						)}
					>
						{option.icon}
						{option.label}
					</button>
				);
			})}
		</div>
	);
}
