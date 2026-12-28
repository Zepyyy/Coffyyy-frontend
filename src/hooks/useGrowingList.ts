import { useEffect, useState } from "react";
import { useLocation } from "react-router";

const FIRST_ROWS = 60;
const MORE_ROWS = 40;
const STORAGE_PREFIX = "coffyyy:rows:";

/** Rows an earlier visit to this history entry had grown to. */
function storedRows(key: string) {
	try {
		return Number(sessionStorage.getItem(STORAGE_PREFIX + key)) || FIRST_ROWS;
	} catch {
		return FIRST_ROWS;
	}
}

function storeRows(key: string, rows: number) {
	try {
		if (rows > FIRST_ROWS)
			sessionStorage.setItem(STORAGE_PREFIX + key, String(rows));
	} catch {
		// Private mode: Back then starts from a short list.
	}
}

/**
 * How many rows of a long list to draw: a screenful or two, then more as the
 * end comes near. Back starts from as many rows as before, so the page is tall
 * enough to land in the same place. `listKey` names what is listed; another
 * list starts short again.
 */
export function useGrowingList(listKey: string, total: number) {
	const { key } = useLocation();
	const [list, setList] = useState(() => ({ listKey, rows: storedRows(key) }));
	if (list.listKey !== listKey) setList({ listKey, rows: storedRows(key) });
	const { rows } = list;
	const hasMore = rows < total;
	const [end, setEnd] = useState<HTMLElement | null>(null);

	useEffect(() => storeRows(key, rows), [key, rows]);

	useEffect(() => {
		if (!hasMore || !end) return;
		const show = (count: number) =>
			setList((current) => ({ ...current, rows: count }));
		const observer = new IntersectionObserver(
			([entry]) => entry.isIntersecting && show(rows + MORE_ROWS),
			{ rootMargin: "1200px" },
		);
		observer.observe(end);
		// The browser's own find only sees rows that are drawn.
		const onFind = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f")
				show(total);
		};
		window.addEventListener("keydown", onFind);
		return () => {
			observer.disconnect();
			window.removeEventListener("keydown", onFind);
		};
	}, [end, hasMore, rows, total]);

	return {
		rows,
		hasMore,
		/** The `ref` of an element right after the last row. */
		watchEnd: setEnd,
		showAll: () => setList((current) => ({ ...current, rows: total })),
	};
}
