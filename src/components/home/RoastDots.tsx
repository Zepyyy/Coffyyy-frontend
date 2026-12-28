import { Flame } from "lucide-react";

export default function RoastDots({ level }: { level: number | undefined }) {
	const levelToShow = level ?? 0;
	return (
		<span
			className="flex items-center gap-0.5"
			role="img"
			aria-label={`Roast ${levelToShow} of 10`}
		>
			<Flame size={12} className="mr-1 mb-0.5 text-current" strokeWidth={3} />
			{Array.from({ length: 10 }).map((_, i) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: static list
					key={i}
					className={`h-2 w-1 ${i < levelToShow ? "bg-current opacity-70" : "bg-current opacity-15"}`}
				/>
			))}
		</span>
	);
}
