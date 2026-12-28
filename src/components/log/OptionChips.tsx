import { cn, getColorSwatch } from "@/lib/utils";

export default function OptionChips({
	options,
	value,
	onChange,
	unknown,
	withDot,
	requiredField,
}: {
	options: string[];
	value: string;
	onChange: (v: string) => void;
	unknown?: string;
	withDot?: boolean;
	requiredField?: string;
}) {
	return (
		<div
			className={cn(
				"space-y-2",
				requiredField && "rounded-sm border border-destructive/60 p-2",
			)}
		>
			<div className="flex flex-wrap gap-1.5">
				{options.map((opt) => (
					<button
						key={opt}
						type="button"
						// Keep a neighbouring text box focused: leaving it commits its
						// text, and this tap would then undo it.
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => onChange(value === opt ? "" : opt)}
						className={cn(
							"flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-sans text-sm transition-colors",
							opt === unknown
								? value === opt
									? "border-dye bg-dye/5 text-dye-deep"
									: "border-dye/30 bg-background text-muted-foreground hover:border-dye hover:text-foreground"
								: value === opt
									? "border-dye/30 bg-dye/25 text-dye-deep"
									: "border-border bg-background text-muted-foreground hover:border-dye/60 hover:dark:border-dye/40 hover:text-foreground",
						)}
					>
						{withDot && (
							<span className={cn("w-2 h-2", getColorSwatch(opt).stripe)} />
						)}
						{opt}
					</button>
				))}
			</div>
			{requiredField && (
				<p className="text-xs text-destructive">{requiredField}</p>
			)}
		</div>
	);
}
