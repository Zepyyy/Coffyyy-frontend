import { Check } from "lucide-react";
import type { ReactNode } from "react";

export default function PickCard({
	name,
	stripe,
	selected,
	onClick,
	children,
}: {
	name: string;
	/** Background class of the band along the top. */
	stripe?: string;
	selected: boolean;
	onClick: () => void;
	/** The line under the name. */
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			aria-pressed={selected}
			data-slot="toggle"
			className={`hover-line relative h-fit cursor-pointer rounded-xl border text-start shadow-card transition-colors ${
				selected
					? "border-dye bg-dye-tint ring-1 ring-dye/40"
					: "border-line bg-paper hover:border-line-strong"
			}`}
			onClick={onClick}
		>
			{stripe && <div className={`h-1.5 w-full ${stripe}`} />}
			<div className="px-2.5 py-2">
				<p className="line-clamp-1 font-display text-base font-semibold leading-snug text-foreground">
					{name}
				</p>
				{children}
			</div>
			{selected && (
				<Check
					className="absolute right-2 top-3 size-3.5 text-dye-deep"
					aria-hidden
				/>
			)}
		</button>
	);
}
