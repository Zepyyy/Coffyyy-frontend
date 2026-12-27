import { type BrewMethod, formatRatio } from "@/lib/brewMethods";
import { cn } from "@/lib/utils";
import type { Recipes } from "@/types/RecipeTypes";
import { chipClass } from "./formStyles";

/** The recipes that fit this brew, built-in choices first. */
export default function RecipeChips({
	method,
	recipes,
	selectedId,
	starterActive,
	onPick,
	onStarter,
}: {
	method: BrewMethod;
	recipes: Recipes[];
	selectedId: number | undefined;
	/** The four-pour V60 starter is chosen. */
	starterActive: boolean;
	onPick: (recipe: Recipes | null) => void;
	onStarter: () => void;
}) {
	const pourOver = method === "pour-over";
	const none = selectedId == null && !starterActive;
	return (
		<div className="flex flex-wrap gap-1.5" role="group" aria-label="Recipe">
			<button
				type="button"
				onClick={() => onPick(null)}
				className={chipClass(none)}
				data-active={none}
				aria-pressed={none}
			>
				{pourOver ? "Three pours" : "No recipe"}
			</button>
			{pourOver && (
				<button
					type="button"
					aria-pressed={starterActive}
					data-active={starterActive}
					className={chipClass(starterActive)}
					onClick={onStarter}
				>
					Four pours
				</button>
			)}
			{recipes.map((recipe) => {
				const active = selectedId === recipe.id;
				return (
					<button
						key={recipe.id}
						type="button"
						onClick={() => onPick(active && !pourOver ? null : recipe)}
						className={cn(chipClass(active), "max-w-full break-words")}
						data-active={active}
						aria-pressed={active}
					>
						{recipe.name}
						<span className="ml-1.5 text-ink-faint">
							{formatRatio(recipe.beanWeight, recipe.brewWeight)}
						</span>
					</button>
				);
			})}
		</div>
	);
}
