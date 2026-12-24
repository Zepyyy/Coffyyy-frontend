import { useSearchParams } from "react-router";
import { DEFAULT_BACKGROUND } from "./creatures";
import { pageMotion } from "./motion";
import { SCENES } from "./scenes";
import { useGrainPrefs } from "./useGrainPrefs";

export function useActiveBackground() {
	const [params] = useSearchParams();
	const prefs = useGrainPrefs();
	const trial = params.get("grain");
	const preview = trial !== null && Object.hasOwn(SCENES, trial);
	const saved = Object.hasOwn(SCENES, prefs.scene)
		? prefs.scene
		: DEFAULT_BACKGROUND;

	return {
		id: preview ? trial : saved,
		prefs,
		animated:
			pageMotion(
				prefs.motion,
				preview,
				params.get("motion") ?? params.get("grainMotion"),
			) ?? undefined,
	};
}
