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
					? "border-crema bg-crema-tint ring-1 ring-crema/40"
					: "border-line bg-paper-raised hover:border-line-strong"
			}`}
			onClick={onClick}
		>
			{stripe && <div className={`h-1.5 w-full ${stripe}`} />}
			<div className="px-2.5 py-2">
				<p className="line-clamp-1 font-display text-base font-semibold leading-snug tracking-tight text-foreground">
					{name}
				</p>
				{children}
			</div>
			{selected && (
				<div className="absolute right-1.5 top-2.5 flex size-4 items-center justify-center bg-ink">
					<Check className="size-2.5 text-paper" />
				</div>
			)}
		</button>
	);
}
