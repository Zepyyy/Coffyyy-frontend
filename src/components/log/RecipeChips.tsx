import { type BrewMethod, formatRatio } from "@/lib/brewMethods";
import type { Recipes } from "@/types/RecipeTypes";
import Chip from "./Chip";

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
			<Chip active={none} onClick={() => onPick(null)}>
				{pourOver ? "Three pours" : "No recipe"}
			</Chip>
			{pourOver && (
				<Chip active={starterActive} onClick={onStarter}>
					Four pours
				</Chip>
			)}
			{recipes.map((recipe) => {
				const active = selectedId === recipe.id;
				return (
					<Chip
						active={active}
						key={recipe.id}
						onClick={() => onPick(active && !pourOver ? null : recipe)}
						className="max-w-full break-words"
					>
						{recipe.name}
						<span className="ml-1.5 text-ink-faint">
							{formatRatio(recipe.beanWeight, recipe.brewWeight)}
						</span>
					</Chip>
				);
			})}
		</div>
	);
}
