import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const nudgeClass =
	"flex w-14 shrink-0 touch-manipulation select-none items-center justify-center text-ink-soft transition-colors hover:bg-paper-sunken hover:text-foreground active:bg-crema-tint";

const round = (value: number) => Number(value.toFixed(2));

/**
 * A number set by thumb: − and + either side of a figure you can tap to type.
 * A decimal comma works. `value` null shows the placeholder, and the first
 * nudge lands on `start`.
 */
export default function NumberField({
	value,
	onChange,
	label,
	unit,
	step = 1,
	min = 0,
	max = Number.POSITIVE_INFINITY,
	start,
	allowEmpty = false,
	describedBy,
	className,
	inputClassName,
}: {
	value: number | null;
	onChange: (value: number | null) => void;
	/** Accessible name, unit included. */
	label: string;
	unit?: string;
	step?: number;
	min?: number;
	max?: number;
	start?: number;
	allowEmpty?: boolean;
	describedBy?: string;
	className?: string;
	inputClassName?: string;
}) {
	const [draft, setDraft] = useState<string | null>(null);
	const clamp = (next: number) => Math.min(max, Math.max(min, round(next)));

	function type(text: string) {
		setDraft(text);
		const parsed = Number(text.trim().replace(",", "."));
		if (text.trim() !== "" && parsed >= min && parsed <= max)
			onChange(round(parsed));
		else if (allowEmpty) onChange(null);
	}

	function nudge(direction: -1 | 1) {
		setDraft(null);
		onChange(clamp(value == null ? (start ?? min) : value + direction * step));
	}

	return (
		<div
			className={cn(
				"flex items-stretch border border-line-strong bg-paper-raised focus-within:border-crema",
				className,
			)}
		>
			<button
				type="button"
				className={cn(nudgeClass, "border-r border-line")}
				aria-label={`${label}, less`}
				onClick={() => nudge(-1)}
			>
				<Minus className="size-5" aria-hidden />
			</button>
			<div className="relative min-w-0 flex-1">
				<input
					type="text"
					inputMode="decimal"
					autoComplete="off"
					enterKeyHint="done"
					aria-label={label}
					aria-describedby={describedBy}
					value={draft ?? (value == null ? "" : String(value))}
					placeholder="–"
					onChange={(event) => type(event.target.value)}
					onFocus={(event) => event.target.select()}
					onBlur={() => setDraft(null)}
					onKeyDown={(event) => {
						if (event.key === "Enter") {
							// Done typing, not done with the shot.
							event.preventDefault();
							event.currentTarget.blur();
						} else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
							event.preventDefault();
							nudge(event.key === "ArrowUp" ? 1 : -1);
						}
					}}
					className={cn(
						"h-16 w-full min-w-0 bg-transparent px-1 text-center font-data font-semibold tabular-nums text-foreground placeholder:font-normal placeholder:text-ink-faint focus:outline-none",
						inputClassName,
					)}
				/>
				{unit && value != null && draft == null && (
					<span
						aria-hidden
						className="pointer-events-none absolute right-2 bottom-2 font-data text-xs text-ink-faint"
					>
						{unit}
					</span>
				)}
			</div>
			<button
				type="button"
				className={cn(nudgeClass, "border-l border-line")}
				aria-label={`${label}, more`}
				onClick={() => nudge(1)}
			>
				<Plus className="size-5" aria-hidden />
			</button>
		</div>
	);
}
