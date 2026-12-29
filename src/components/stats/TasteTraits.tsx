import { Link } from "react-router";
import RatingKey from "@/components/ui/RatingKey";
import { starsLabel } from "@/lib/beanPicks";
import type { JudgedCoffee, TasteTrait } from "@/lib/journalStats";
import { ratingCell, ratingInk } from "@/lib/ratingInk";
import { cn } from "@/lib/utils";

const TITLES: Record<TasteTrait["id"], string> = {
	country: "Country",
	note: "Main note",
	process: "Process",
	roaster: "Roaster",
};

function CoffeeSquare({ coffee: { bean, liking } }: { coffee: JudgedCoffee }) {
	const label = `${bean.name} · ${starsLabel(liking)}`;
	return (
		<Link
			to={`/beans/${bean.id}`}
			className={cn(ratingCell, "transition-colors hover:border-ink")}
			style={{ background: ratingInk(liking) }}
			title={label}
			aria-label={label}
		/>
	);
}

/** Every coffee as a square, sorted under what it has in common with others. */
export default function TasteTraits({ traits }: { traits: TasteTrait[] }) {
	return (
		<div className="space-y-8">
			<div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
				{traits.map(({ id, groups, once }) => (
					<div key={id} className="min-w-0">
						<h3 className="border-b border-line-strong pb-2 text-[15px] font-medium text-foreground">
							{TITLES[id]}
						</h3>
						<ul className="divide-y divide-line">
							{groups.map(({ name, coffees, average }) => (
								<li
									key={name}
									className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-[15px]"
								>
									<span className="break-words text-foreground">{name}</span>
									<ul className="flex flex-wrap gap-0.5">
										{coffees.map((coffee) => (
											<li key={coffee.bean.id}>
												<CoffeeSquare coffee={coffee} />
											</li>
										))}
									</ul>
									<span className="font-data text-foreground">
										{starsLabel(average)}
									</span>
								</li>
							))}
						</ul>
						{once.length > 0 && (
							<p className="border-t border-line pt-2.5 text-sm text-ink-soft">
								Only once: {once.join(", ")}
							</p>
						)}
					</div>
				))}
			</div>
			<RatingKey />
		</div>
	);
}
