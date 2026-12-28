import { useState } from "react";
import OptionChips from "@/components/log/OptionChips";
import { cn } from "@/lib/utils";

export default function SingleChoiceChips({
	options,
	selected,
	onChange,
	placeholder,
	requiredField,
	id,
}: {
	options: string[];
	selected: string;
	onChange: (v: string) => void;
	placeholder: string;
	requiredField?: string;
	/** Of the text box, for its label. */
	id?: string;
}) {
	const [draft, setDraft] = useState("");
	const pending = draft.trim();
	function commit() {
		if (pending) onChange(pending);
		setDraft("");
	}
	const allChips = [
		...new Set([...options, selected, pending].filter(Boolean)),
	];
	return (
		<div
			className={cn(
				"space-y-2",
				requiredField && "rounded-sm border border-destructive/60 p-2",
			)}
		>
			<OptionChips
				options={allChips}
				value={selected}
				onChange={(option) => {
					// A tapped chip wins over half-typed text.
					setDraft("");
					onChange(option);
				}}
			/>
			<div className="flex gap-2">
				<input
					id={id}
					className="flex-1 rounded-lg border border-line-strong bg-paper-raised px-3 py-1.5 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-crema/60"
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
