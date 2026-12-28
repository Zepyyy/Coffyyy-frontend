import { Plus } from "lucide-react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

export default function AddCard({
	to,
	label,
	className,
}: {
	to: string;
	label: string;
	className?: string;
}) {
	return (
		<Link
			to={to}
			className={cn(
				"sprouting group flex h-full w-full flex-col items-center justify-center gap-2 border border-line bg-paper text-ink-soft transition-colors hover:bg-paper-raised hover:text-foreground",
				className,
			)}
		>
			<Plus
				strokeWidth={1.5}
				className="size-6 transition-transform duration-300 ease-soft group-hover:rotate-90"
			/>
			<span className="text-[15px] font-medium">{label}</span>
		</Link>
	);
}
