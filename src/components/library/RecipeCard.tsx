import { ArrowRight, Pencil } from "lucide-react";
import { Link } from "react-router";
import { MethodStamp } from "@/components/method/MethodMarks";
import type { RecipeBrewStats } from "@/lib/api/recipeStats";
import { recipeSummaryLine } from "@/lib/recipeForm";
import type { Recipes } from "@/types/RecipeTypes";

function brewCountLabel(stats: RecipeBrewStats | undefined) {
	const count = stats?.brewCount ?? 0;
	if (count === 0) return "Not brewed yet";
	const brews = `${count} brew${count === 1 ? "" : "s"}`;
	return stats?.averageRating != null
		? `${brews} · avg ${stats.averageRating.toFixed(1)}★`
		: brews;
}

/** Recipe card: the target read like a recipe card's spec line. */
export default function RecipeCard({
	recipe,
	beanName,
	stats,
}: {
	recipe: Recipes;
	beanName?: string;
	stats?: RecipeBrewStats;
}) {
	return (
		<div className="hover-line relative flex min-w-0 [overflow-wrap:anywhere] h-full w-full flex-col rounded-xl border border-line bg-paper-raised shadow-card">
			<MethodStamp
				method={recipe.method}
				size="sm"
				tilt
				className="absolute -top-2 right-4"
			/>
			<article className="relative border-b border-line/60 p-5 pr-16">
				<div className="font-display text-xl font-semibold leading-tight tracking-tight text-foreground">
					{recipe.name}
				</div>
				<div className="mt-1 font-data text-[10px] uppercase tracking-[0.12em] text-ink-faint">
					{beanName ?? "Any bean"}
				</div>
			</article>

			<article className="flex flex-1 flex-col gap-3 p-5">
				<p className="font-data text-xs text-foreground/90">
					{recipeSummaryLine(recipe)}
					{recipe.pours &&
						` · ${recipe.pours.length} ${recipe.pours.length === 1 ? "pour" : "pours"}`}
				</p>
				{recipe.grindSize != null && (
					<div className="flex items-baseline gap-2">
						<span className="eyebrow shrink-0">Grind</span>
						<span
							className="mx-1 h-px flex-1 border-b border-dotted border-line-strong"
							aria-hidden
						/>
						<span className="font-data text-xs text-foreground/90">
							{recipe.grindSize}
						</span>
					</div>
				)}
				{(stats?.brewCount ?? 0) > 0 ? (
					<Link
						to={`/history?recipe=${recipe.id}`}
						aria-label={`View brews following ${recipe.name}`}
						className="word-link w-fit py-1 font-data text-[10px] uppercase tracking-[0.12em] text-ink-faint hover:text-foreground"
					>
						{brewCountLabel(stats)} →
					</Link>
				) : (
					<p className="font-data text-[10px] uppercase tracking-[0.12em] text-ink-faint">
						{brewCountLabel(stats)}
					</p>
				)}
			</article>

			<div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-4 pb-4">
				<Link
					to={`/recipes/${recipe.id}`}
					className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1 text-sm text-ink-faint transition-colors hover:text-foreground"
				>
					<Pencil className="size-3" aria-hidden />
					Edit
				</Link>
				<Link
					to={`/log/brew?recipe=${recipe.id}`}
					className="group inline-flex min-h-11 items-center gap-2 bg-ink px-4 py-1 text-sm text-paper transition-colors hover:bg-ink/85"
				>
					{recipe.method === "pour-over" ? "Open guide" : "Brew this"}
					<ArrowRight
						className="size-3.5 transition-transform duration-300 ease-soft group-hover:translate-x-1"
						aria-hidden
					/>
				</Link>
			</div>
		</div>
	);
}
