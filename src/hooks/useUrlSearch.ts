import { useEffect, useRef, useState } from "react";

/**
 * Search text that follows the keyboard at once and the URL shortly after.
 * Binding the input to the URL loses letters typed before it re-renders.
 */
export function useUrlSearch(value: string, commit: (value: string) => void) {
	const [text, setText] = useState(value);
	const [known, setKnown] = useState(value);
	const [committed, setCommitted] = useState(value);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const latestCommit = useRef(commit);

	// The URL changed without us, such as a nav link: show what it says.
	if (value !== known) {
		setKnown(value);
		if (value !== committed) {
			setCommitted(value);
			setText(value);
		}
	}

	useEffect(() => {
		latestCommit.current = commit;
	});
	useEffect(() => () => clearTimeout(timer.current), []);

	function send(next: string) {
		setCommitted(next);
		latestCommit.current(next);
	}

	return {
		text,
		type(next: string) {
			setText(next);
			clearTimeout(timer.current);
			timer.current = setTimeout(() => send(next), 150);
		},
		/** Empties the field now and drops what was still waiting. */
		clear() {
			clearTimeout(timer.current);
			setText("");
			setCommitted("");
		},
	};
}
