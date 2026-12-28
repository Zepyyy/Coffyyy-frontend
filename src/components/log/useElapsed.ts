import { useEffect, useState } from "react";
import { shotElapsed } from "./shotSession";

/** Whole seconds since `startedAt`, ticking while `running`. */
export function useElapsed(startedAt: number | null, running = true) {
	const [elapsed, setElapsed] = useState(() =>
		shotElapsed({ startedAt }, Date.now()),
	);
	useEffect(() => {
		if (!running) return;
		const tick = () => setElapsed(shotElapsed({ startedAt }, Date.now()));
		tick();
		const timer = window.setInterval(tick, 200);
		document.addEventListener("visibilitychange", tick);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", tick);
		};
	}, [startedAt, running]);
	return elapsed;
}
