import { Link } from "react-router";
import { Button } from "@/components/ui/button";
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
				"space-y-3 border border-dashed border-line-strong bg-paper-raised/50 p-12 text-center",
				className,
			)}
		>
			<p className="font-display text-2xl text-foreground/60">{title}</p>
			<p className="font-sans text-sm text-muted-foreground">{body}</p>
			<Button asChild variant="ink" className="mt-2">
				<Link to={to}>{action}</Link>
			</Button>
		</div>
	);
}
