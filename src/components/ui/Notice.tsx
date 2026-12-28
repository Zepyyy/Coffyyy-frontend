import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import Ornament from "@/components/ornament/Ornament";
import { cn } from "@/lib/utils";

/** Nothing here yet, and where to go next. */
export default function Notice({
	title,
	body,
	to,
	action,
	className,
}: {
	title: string;
	body: string;
	to: string;
	action: string;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex flex-col items-center gap-3 px-6 py-12 text-center",
				className,
			)}
		>
			<div className="relative h-28 w-60 max-w-full empty:hidden">
				<Ornament piece="sprig" />
			</div>
			<p className="font-display text-3xl text-foreground">{title}</p>
			<p className="font-sans text-sm text-muted-foreground">{body}</p>
			<Button asChild variant="ink" className="mt-2">
				<Link to={to}>{action}</Link>
			</Button>
		</div>
	);
}
