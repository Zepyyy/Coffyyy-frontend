import { useLocation } from "react-router";
import { isPanorama, LIVING_COFFEE_BACKGROUND } from "./creatures";
import Panorama from "./Panorama";
import GrainField from "./GrainField";
import { SCENES } from "./scenes";
import { useActiveBackground } from "./useActiveBackground";
import { printFor } from "./useGrainPrefs";

/** Shared journal background. Living Coffee is drawn within the Home greeting. */
export default function PageGrain() {
	const { pathname } = useLocation();
	const { id, prefs, animated } = useActiveBackground();
	const isLivingCoffee = id === LIVING_COFFEE_BACKGROUND;
	if (
		(isLivingCoffee || isPanorama(id)) &&
		(pathname === "/home" || pathname === "/home/")
	)
		return null;

	if (isPanorama(id))
		return (
			<div className="journal-margins">
				<Panorama scene={id} animated={animated} />
			</div>
		);
	const scene = isLivingCoffee ? "cherry" : id;
	return (
		<GrainField
			scene={SCENES[scene]}
			print={printFor(prefs, scene)}
			animated={animated}
		/>
	);
}
