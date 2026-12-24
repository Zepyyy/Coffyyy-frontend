import { useSearchParams } from "react-router";
import { BACKGROUNDS } from "./creatures";
import { pageMotion } from "./motion";
import { useGrainPrefs } from "./useGrainPrefs";

export function useActiveBackground() {
	const [params] = useSearchParams();
	const prefs = useGrainPrefs();
	const trial = params.get("grain");
	const preview = trial !== null && BACKGROUNDS.some(({ id }) => id === trial);
	return {
		id: preview ? trial : prefs.scene,
		prefs,
		animated:
			pageMotion(
				prefs.motion,
				preview,
				params.get("motion") ?? params.get("grainMotion"),
			) ?? undefined,
	};
}
