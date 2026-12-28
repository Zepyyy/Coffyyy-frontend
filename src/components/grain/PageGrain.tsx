import { useLocation } from "react-router";
import Ornament from "@/components/ornament/Ornament";
import { useTheme } from "@/contexts/ThemeContext";
import { isPanorama } from "./creatures";
import Panorama from "./Panorama";
import GrainField from "./GrainField";
import { SCENES } from "./scenes";
import { useActiveBackground } from "./useActiveBackground";
import { printFor } from "./useGrainPrefs";

/**
 * What surrounds the journal. The original look has its painted backgrounds
 * (Home draws a panorama as its own cover); every other look puts its ornament
 * in the margins and makes it afresh as you turn to a new page.
 */
export default function PageGrain() {
	const { pathname } = useLocation();
	const { look } = useTheme();
	const { id, prefs, animated } = useActiveBackground();
	if (look !== "original")
		return (
			<div
				className="fixed inset-x-0 bottom-0 top-[calc(4rem+env(safe-area-inset-top))] hidden sm:block"
				aria-hidden
			>
				<Ornament
					key={pathname}
					replay
					piece="margins"
					// Home's cover already holds the one spot of accent.
					accent={!pathname.startsWith("/home")}
					animated={animated}
				/>
			</div>
		);
	// Drawn scenes measure the journal pages; a bean's page stays plain.
	if (pathname.startsWith("/beans/")) return null;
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
