import { useRef, useState } from "react";
import cue from "@/assets/pour.wav";

// Reuse the element first played by the Start gesture for subsequent cues.
export function usePourChime() {
	const player = useRef<HTMLAudioElement | null>(null);
	const [enabled, setEnabled] = useState(() => {
		try {
			return localStorage.getItem("coffyyy.pour-chime") !== "off";
		} catch {
			return true;
		}
	});
	const [blocked, setBlocked] = useState(false);
	function ring() {
		const audio = (player.current ??= new Audio(cue));
		audio.currentTime = 0;
		void audio.play().then(
			() => setBlocked(false),
			() => setBlocked(true),
		);
	}
	function toggle() {
		if (enabled && blocked) {
			ring();
			return;
		}
		if (!enabled) ring();
		else player.current?.pause();
		setEnabled(!enabled);
		try {
			localStorage.setItem("coffyyy.pour-chime", enabled ? "off" : "on");
		} catch {
			/* The preference lasts for this visit. */
		}
	}
	return { ring, toggle, enabled, blocked };
}
