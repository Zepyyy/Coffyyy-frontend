import { useLocation } from "react-router";
import { DEFAULT_BACKGROUND, LIVING_COFFEE_BACKGROUND } from "./creatures";
import GrainField from "./GrainField";
import { SCENES } from "./scenes";
import { useActiveBackground } from "./useActiveBackground";
import { printFor } from "./useGrainPrefs";

/** Shared journal background. Living Coffee is drawn within the Home greeting. */
export default function PageGrain() {
	const { pathname } = useLocation();
	const { id, prefs, animated } = useActiveBackground();
	const isLivingCoffee = id === LIVING_COFFEE_BACKGROUND;
	if (isLivingCoffee && (pathname === "/home" || pathname === "/home/"))
		return null;

	const scene = isLivingCoffee ? DEFAULT_BACKGROUND : id;
	return (
		<GrainField
			scene={SCENES[scene]}
			print={printFor(prefs, scene)}
			animated={animated}
		/>
	);
}
