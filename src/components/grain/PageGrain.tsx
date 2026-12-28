import { useLocation } from "react-router";
import { isPanorama } from "./creatures";
import Panorama from "./Panorama";
import GrainField from "./GrainField";
import { SCENES } from "./scenes";
import { useActiveBackground } from "./useActiveBackground";
import { printFor } from "./useGrainPrefs";

/** Shared journal background. Home draws a panorama as its own cover. */
export default function PageGrain() {
	const { pathname } = useLocation();
	const { id, prefs, animated } = useActiveBackground();
	if (isPanorama(id))
		return pathname === "/home" || pathname === "/home/" ? null : (
			<div className="journal-margins">
				<Panorama scene={id} animated={animated} />
			</div>
		);
	return (
		<GrainField
			scene={SCENES[id]}
			print={printFor(prefs, id)}
			animated={animated}
		/>
	);
}
