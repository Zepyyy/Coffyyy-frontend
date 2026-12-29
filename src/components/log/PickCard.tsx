import { Check } from "lucide-react";
import type { ReactNode } from "react";
import BeanSwatch from "@/components/crest/BeanSwatch";

export default function PickCard({
	name,
	beanId,
	selected,
	onClick,
	children,
}: {
	name: string;
	/** The bean whose cloth runs along the top. */
	beanId?: number;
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
			{beanId != null && (
				<BeanSwatch beanId={beanId} className="block h-1.5 w-full" />
			)}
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
