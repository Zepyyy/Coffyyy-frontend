import { useState } from "react";
import { cn } from "@/lib/utils";

export default function MultiChips({
	suggestions,
	selected,
	onToggle,
	placeholder,
	requiredField,
}: {
	suggestions: string[];
	selected: string[];
	onToggle: (v: string) => void;
	placeholder: string;
	requiredField?: string;
}) {
	const [draft, setDraft] = useState("");
	const pending = draft.trim();
	function commit() {
		if (pending && !selected.includes(pending)) onToggle(pending);
		setDraft("");
	}
	const baseChips = [
		...suggestions,
		...selected.filter((s) => !suggestions.includes(s)),
	];
	const allChips =
		pending && !baseChips.includes(pending)
			? [...baseChips, pending]
			: baseChips;

	return (
		<div
			className={cn(
				"space-y-2",
				requiredField && "rounded-sm border border-destructive/60 p-2",
			)}
		>
			{allChips.length > 0 && (
				<div className="flex flex-wrap gap-1.5">
					{allChips.map((s) => {
						const isPending = s === pending && !selected.includes(s);
						return (
							<button
								key={s}
								type="button"
								// Keep the box focused: leaving it adds its text, and this tap
								// would then take it away again.
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => (isPending ? commit() : onToggle(s))}
								className={cn(
									"flex items-center gap-1.5 rounded-lg border px-3 py-2 font-sans text-xs sm:px-2.5 sm:py-1 font-medium transition-colors",
									selected.includes(s)
										? "border-dye bg-dye-tint text-dye-deep"
										: isPending
											? "border-dye/50 text-foreground hover:border-dye"
											: "border-line bg-paper text-ink-soft hover:border-dye/40 hover:text-foreground",
								)}
							>
								{s}
								{selected.includes(s) ? (
									<span className="opacity-50 hover:opacity-100 leading-none text-sm">
										×
									</span>
								) : (
									<span>+</span>
								)}
							</button>
						);
					})}
				</div>
			)}
			<div className="flex gap-2">
				<input
					className="flex-1 rounded-lg border border-line-strong bg-paper px-3 py-1.5 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-dye/60"
					placeholder={placeholder}
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter" || e.key === ",") {
							e.preventDefault();
							commit();
						}
					}}
					onBlur={commit}
				/>
			</div>
			{requiredField && (
				<p className="text-xs text-destructive">{requiredField}</p>
			)}
		</div>
	);
}
