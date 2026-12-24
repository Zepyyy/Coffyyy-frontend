import type { Print } from "./engine";
import GrainField from "./GrainField";
import { coffeeBranch } from "./scenes/coffee-branch";
import "./coffee-branch.css";

export default function LivingCoffeeBranch({
	print,
	animated,
}: {
	print: Print;
	animated?: boolean;
}) {
	return (
		<div className="living-coffee-branch" aria-hidden="true">
			<GrainField scene={coffeeBranch} print={print} animated={animated} />
		</div>
	);
}
