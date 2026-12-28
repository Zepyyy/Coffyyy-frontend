import { useSearchParams } from "react-router";
import { BACKGROUNDS } from "./creatures";
import { pageMotion } from "./motion";
import { setGrainPrefs, useGrainPrefs } from "./useGrainPrefs";

export function useActiveBackground() {
	const [params] = useSearchParams();
	const prefs = useGrainPrefs();
	const trial = params.get("grain");
	const preview = trial !== null && BACKGROUNDS.some(({ id }) => id === trial);
	return {
		id: preview ? trial : prefs.scene,
		prefs,
		animated:
			pageMotion(prefs.motion, preview, params.get("motion")) ?? undefined,
	};
}

/** Saves the opposite of what plays now; a ?motion= would outrank the choice. */
export function useMotionToggle(playing: boolean) {
	const [params, setParams] = useSearchParams();
	return () => {
		setGrainPrefs({ motion: !playing });
		if (!params.has("motion")) return;
		setParams(
			(current) => {
				const next = new URLSearchParams(current);
				next.delete("motion");
				return next;
			},
			{ replace: true },
		);
	};
}
