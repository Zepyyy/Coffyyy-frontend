import { useEffect, useState } from "react";
import { CoffeeBag } from "@/components/library/PackingTable";
import type { Crest } from "@/lib/crests";
import type { Beans } from "@/types/BeanTypes";

/** Long enough to type through: a bag takes a moment to print. */
const SETTLE_MS = 250;

/** The bag the form is filling in. A new color shows at once. */
export default function BagPreview({
	coffee,
	crest,
}: {
	coffee: Beans;
	crest: Crest | undefined;
}) {
	const [printed, setPrinted] = useState(coffee);
	useEffect(() => {
		const timer = setTimeout(() => setPrinted(coffee), SETTLE_MS);
		return () => clearTimeout(timer);
	}, [coffee]);
	return (
		<div className="bean-portrait shrink-0" aria-hidden>
			<CoffeeBag coffee={printed} crest={crest} />
		</div>
	);
}
