import { type ReactNode, useId } from "react";
import CrestMark from "@/components/crest/CrestMark";
import type { Drawing } from "@/components/crest/drawings";
import { CLOTHS, CLOTH_NAMES } from "@/lib/cloths";
import { type Crest, crest as crestOf } from "@/lib/crests";
import type { BeanForm } from "@/types/BeanTypes";

/** Fruit first, then flowers and leaves, then the pantry. */
const DRAWINGS: Record<Drawing, string> = {
	strawberry: "Strawberry",
	cherry: "Cherry",
	blueberry: "Blueberry",
	bramble: "Bramble",
	grape: "Grape",
	apple: "Apple",
	pear: "Pear",
	peach: "Peach",
	apricot: "Apricot",
	plum: "Plum",
	fig: "Fig",
	lychee: "Lychee",
	citrus: "Citrus",
	pineapple: "Pineapple",
	blossom: "Blossom",
	branch: "Coffee branch",
	herb: "Herb",
	maple: "Maple leaf",
	wood: "Acorn",
	wheat: "Wheat",
	cane: "Sugar cane",
	vanilla: "Vanilla",
	anise: "Star anise",
	almond: "Almond",
	hazelnut: "Hazelnut",
	cocoa: "Cocoa",
	honeycomb: "Honeycomb",
	caramel: "Caramel",
};

function Choice({
	group,
	label,
	checked,
	onChoose,
	children,
}: {
	group: string;
	label: string;
	checked: boolean;
	onChoose: () => void;
	children: ReactNode;
}) {
	return (
		<label
			title={label}
			className="relative grid size-11 cursor-pointer place-items-center border border-transparent transition-colors hover:border-line-strong has-checked:border-dye-deep has-checked:bg-dye-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-dye-deep sm:size-12"
		>
			<input
				type="radio"
				name={group}
				aria-label={label}
				checked={checked}
				onChange={onChoose}
				className="sr-only"
			/>
			{children}
		</label>
	);
}

/** The colour of a bean's bag and what is embroidered on it. */
export default function CrestPicker({
	crest,
	chosen,
	onChange,
}: {
	/** What the bag wears now. Undefined while loading. */
	crest: Crest | undefined;
	/** The part of it you chose; its flavours choose the rest. */
	chosen: BeanForm["crest"];
	onChange: (chosen: BeanForm["crest"]) => void;
}) {
	const id = useId();
	const own = chosen.cloth != null || chosen.drawing != null;
	return (
		<div className="min-w-0 flex-1 space-y-5">
			<fieldset className="min-w-0">
				<legend className="font-sans text-sm text-foreground">Color</legend>
				<div className="-ml-1.5 mt-1 flex flex-wrap lg:max-w-[33rem]">
					{CLOTH_NAMES.map((cloth) => (
						<Choice
							key={cloth}
							group={`${id}-cloth`}
							label={cloth[0].toUpperCase() + cloth.slice(1)}
							checked={crest?.cloth === cloth}
							onChoose={() => onChange({ ...chosen, cloth })}
						>
							<span
								className="thread size-7"
								style={{ backgroundColor: CLOTHS[cloth] }}
								aria-hidden
							/>
						</Choice>
					))}
				</div>
			</fieldset>
			<fieldset className="min-w-0">
				<legend className="font-sans text-sm text-foreground">
					Embroidery
				</legend>
				<div className="-ml-1.5 mt-1 flex flex-wrap lg:max-w-[42rem]">
					{(Object.keys(DRAWINGS) as Drawing[]).map((drawing) => (
						<Choice
							key={drawing}
							group={`${id}-drawing`}
							label={DRAWINGS[drawing]}
							checked={crest?.drawing === drawing}
							onChoose={() => onChange({ ...chosen, drawing })}
						>
							<CrestMark
								crest={crestOf(
									drawing,
									crest?.drawing === drawing ? crest.cloth : "silver",
								)}
								still
								className="h-9 sm:h-10"
							/>
						</Choice>
					))}
				</div>
			</fieldset>
			<div className="flex min-h-11 items-center text-sm text-muted-foreground">
				{own ? (
					<button
						type="button"
						onClick={() => onChange({})}
						className="group inline-flex min-h-11 items-center text-[15px] font-medium text-ink-soft hover:text-foreground"
					>
						<span className="word-link">Match its flavors instead</span>
					</button>
				) : (
					"Matches its flavors until you pick."
				)}
			</div>
		</div>
	);
}
