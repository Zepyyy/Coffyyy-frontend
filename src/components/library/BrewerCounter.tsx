import BrewerEngraving from "@/components/library/BrewerEngraving";
import MachineCard from "@/components/library/MachineCard";
import type { Machines } from "@/types/MachineTypes";
import "./packing-table.css";

export default function BrewerCounter({ machines }: { machines: Machines[] }) {
	return (
		<ul
			className="counter-brewers"
			aria-label="Brewers on the counter"
			data-grain-quiet
		>
			{machines.map((machine) => (
				<li key={machine.id}>
					<MachineCard
						machine={machine}
						artwork={<BrewerEngraving method={machine.method} />}
					/>
				</li>
			))}
		</ul>
	);
}
