import { useEffect } from "react";

/** Holds the screen on while a brew is running. */
export function useKeepAwake(active: boolean) {
	useEffect(() => {
		if (!active || !navigator.wakeLock) return;
		let disposed = false;
		let lock: WakeLockSentinel | undefined;
		async function acquire() {
			if (document.hidden || (lock && !lock.released)) return;
			try {
				const next = await navigator.wakeLock.request("screen");
				if (disposed || document.hidden) void next.release();
				else lock = next;
			} catch {
				/* Battery saver and browser policies can decline. */
			}
		}
		void acquire();
		document.addEventListener("visibilitychange", acquire);
		return () => {
			disposed = true;
			document.removeEventListener("visibilitychange", acquire);
			void lock?.release();
		};
	}, [active]);
}
