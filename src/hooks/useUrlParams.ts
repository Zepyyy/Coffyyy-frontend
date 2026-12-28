import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";

/**
 * Search params whose updates add up. The router's own setter works from the
 * last render, so two quick changes in a row would drop the first.
 */
export function useUrlParams() {
	const [params, setParams] = useSearchParams();
	const latest = useRef(params);
	useEffect(() => {
		latest.current = params;
	}, [params]);
	function update(change: (next: URLSearchParams) => void) {
		const next = new URLSearchParams(latest.current);
		change(next);
		latest.current = next;
		setParams(next, { replace: true, preventScrollReset: true });
	}
	return [params, update] as const;
}
