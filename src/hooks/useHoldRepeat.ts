import { type PointerEvent, useCallback, useEffect, useRef } from "react";

const HOLD_MS = 400;
const REPEAT_MS = 80;

/**
 * Button props that run `action` once per click and keep repeating while held.
 * Built on the native click, so keyboards and assistive tech work too.
 */
export function useHoldRepeat(action: () => void) {
	const latest = useRef(action);
	useEffect(() => {
		latest.current = action;
	});
	const timers = useRef<{ timeout?: number; interval?: number }>({});
	const repeated = useRef(false);
	const stop = useCallback(() => {
		window.clearTimeout(timers.current.timeout);
		window.clearInterval(timers.current.interval);
		timers.current = {};
	}, []);
	useEffect(() => stop, [stop]);
	return {
		onClick: (event: React.MouseEvent) => {
			// The click that ends a hold already did its work.
			if (!repeated.current || event.detail === 0) latest.current();
			repeated.current = false;
		},
		onPointerDown: (event: PointerEvent) => {
			if (!event.isPrimary || event.button !== 0) return;
			stop();
			repeated.current = false;
			timers.current.timeout = window.setTimeout(() => {
				repeated.current = true;
				latest.current();
				timers.current.interval = window.setInterval(
					() => latest.current(),
					REPEAT_MS,
				);
			}, HOLD_MS);
		},
		onPointerUp: stop,
		onPointerLeave: stop,
		onPointerCancel: stop,
		onBlur: stop,
	};
}
