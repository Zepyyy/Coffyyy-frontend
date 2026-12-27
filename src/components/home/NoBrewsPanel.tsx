import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod } from "@/types/BrewTypes";
import ShotAdviceNote from "./ShotAdviceNote";

export default function NoBrewsPanel({
	bean,
	method,
}: {
	bean: Beans;
	method: BrewMethod;
}) {
	const espresso = method === "espresso";
	return (
		<div className="border border-line bg-paper-raised">
			<div className="border-b border-line/70 px-5 py-4">
				<Link
					to={`/beans/${bean.id}`}
					className="font-display text-xl font-semibold tracking-tight text-foreground hover:underline hover:decoration-1 hover:underline-offset-4"
				>
					{bean.name}
				</Link>
				<p className="eyebrow mt-1">No brews yet</p>
			</div>
			<div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
				{espresso && <ShotAdviceNote beanId={bean.id} />}
				<Button asChild variant="ink" className="h-12 shrink-0">
					<Link to={`/log/brew?bean=${bean.id}&method=${method}`}>
						{espresso ? "Pull a shot" : "Log first brew"}
					</Link>
				</Button>
			</div>
		</div>
	);
}
