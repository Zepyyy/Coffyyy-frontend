import { clockTime, type PourGuide } from "@/lib/pourSchedule";
import type { BrewLogForm } from "./brewForm";
import type { Recipes } from "@/types/RecipeTypes";
import { Link } from "react-router";

export default function PourPreview({
	guide,
	form,
	recipe,
	grindHint,
}: {
	guide: PourGuide;
	form: BrewLogForm;
	recipe?: Recipes;
	grindHint: string;
}) {
	return (
		<section
			className="border border-line bg-paper-raised p-4 sm:p-5"
			aria-label="Pour plan"
		>
			<div className="flex items-baseline justify-between gap-2">
				<h2 className="min-w-0 break-words font-display text-2xl italic tracking-tight">
					{recipe?.name ??
						(guide.steps.length === 4 ? "Four pours" : "Three pours")}
				</h2>
				<span className="font-data text-lg">{clockTime(guide.duration)}</span>
			</div>
			<p className="mt-1 text-sm">
				Grind <strong>{form.beanWeight} g</strong> at{" "}
				<strong>{form.grindSize}</strong>.{" "}
				{recipe?.waterTemp
					? `Heat ${form.brewWeight} g to ${recipe.waterTemp}°C.`
					: `Boil ${form.brewWeight} g of water.`}
			</p>
			<p className="mt-1 text-xs text-ink-soft">{grindHint}</p>
			<ol className="my-3 grid grid-cols-[repeat(auto-fit,minmax(min(4.5rem,100%),1fr))] gap-y-3 border-y border-line py-3 font-data">
				{guide.steps.map(({ atSeconds, grams }, i) => (
					<li className="grid gap-1" key={atSeconds}>
						<span className="text-xs text-ink-soft">
							{clockTime(atSeconds)}
						</span>
						<strong className="text-base">
							+{Number((grams - (guide.steps[i - 1]?.grams ?? 0)).toFixed(1))}g
						</strong>
						<span className="text-xs text-ink-soft">to {grams}g</span>
					</li>
				))}
			</ol>
			{recipe?.notes && (
				<p className="mb-2 whitespace-pre-wrap break-words text-sm">
					{recipe.notes}
				</p>
			)}
			<div className="flex flex-wrap items-center justify-between gap-x-3 text-sm text-ink-soft">
				<p>Zero the scale. Start as you pour.</p>
				{recipe && (
					<Link
						className="inline-flex min-h-11 items-center underline underline-offset-4"
						to={`/recipes/${recipe.id}`}
					>
						Edit recipe
					</Link>
				)}
			</div>
		</section>
	);
}
